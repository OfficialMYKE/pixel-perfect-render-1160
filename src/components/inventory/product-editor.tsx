import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, X, ArrowUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { NAV_SUBS, CATEGORY_LABELS } from "@/lib/catalog";
import { inventorySchema, imageFileError, IMAGE_BUCKET, MAX_IMAGES } from "@/lib/inventory";
import { saveInventory } from "@/lib/inventory.functions";
import { PUBLIC_CATALOG_QUERY_KEY } from "@/lib/catalog-data";

type Row = Tables<"inventory_products">;
type Photo = { key: string; src: string; file?: File; path?: string };
export default function ProductEditor({ row, onClose, onSaved }: { row: Row | null; onClose: () => void; onSaved: (message: string) => void }) {
  const cache = useQueryClient();
  const save = useServerFn(saveInventory);
  const [id] = useState(() => row?.id ?? crypto.randomUUID());
  const [category, setCategory] = useState(row?.category ?? "hombre");
  const [sub, setSub] = useState(row?.sub ?? "");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState("");
  const [loadingPhotos, setLoadingPhotos] = useState(Boolean(row?.images.length));
  const blobs = useRef<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    let active = true;
    if (row?.images.length) {
      supabase.storage.from(IMAGE_BUCKET).createSignedUrls(row.images, 3600).then(({ data, error: e }) => {
        if (!active) return;
        if (e || !data || data.some(p => !p.signedUrl || p.error)) setError("No pudimos cargar las fotos. Cierra y vuelve a abrir la prenda antes de guardar.");
        else setPhotos(data.map(p => ({ key: p.path!, path: p.path!, src: p.signedUrl! })));
        setLoadingPhotos(false);
      }).catch(() => {
        if (!active) return;
        setError("No pudimos cargar las fotos. Cierra y vuelve a abrir la prenda antes de guardar.");
        setPhotoFailed(true);
        setLoadingPhotos(false);
      });
    }
    return () => { active = false; blobs.current.forEach(url => URL.revokeObjectURL(url)); };
  }, [row]);
  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => { if (!loadingPhotos && row?.images.length && !photos.length && error) setPhotoFailed(true); }, [loadingPhotos, row, photos.length, error]);
  const mutation = useMutation({
    mutationFn: async (form: FormData) => {
      const values = inventorySchema.parse({
        name: String(form.get("name")), description: String(form.get("description")), brand: String(form.get("brand")),
        category, sub, price: Number(form.get("price")), stock: Number(form.get("stock")),
        sizes: [...new Set(String(form.get("sizes")).split(",").map(s => s.trim()).filter(Boolean))],
        images: [],
      });
      const uploaded: string[] = [];
      const paths: string[] = [];
      try {
        for (const photo of photos) {
          if (photo.file) {
            const extension = photo.file.type === "image/jpeg" ? "jpg" : photo.file.type === "image/png" ? "png" : "webp";
            const path = `${id}/${crypto.randomUUID()}.${extension}`;
            const { error: uploadError } = await supabase.storage.from(IMAGE_BUCKET).upload(path, photo.file, { contentType: photo.file.type, upsert: false });
            if (uploadError) throw new Error("No pudimos subir una foto. Tus cambios siguen aquí; vuelve a intentar guardar.");
            uploaded.push(path); paths.push(path);
          } else if (photo.path) paths.push(photo.path);
        }
        await save({ data: { id, ...(row ? { updatedAt: row.updated_at } : {}), product: { ...values, images: paths } } });
      } catch (e) {
        if (uploaded.length) await supabase.storage.from(IMAGE_BUCKET).remove(uploaded);
        throw e;
      }
      const removed = row?.images.filter(p => !paths.includes(p)) ?? [];
      if (removed.length) {
        const { error: cleanup } = await supabase.storage.from(IMAGE_BUCKET).remove(removed);
        if (cleanup) return "Prenda guardada. No se pudieron eliminar algunas fotos anteriores del almacenamiento.";
      }
      return "Prenda guardada correctamente.";
    },
    onSuccess: async message => { await Promise.all([cache.invalidateQueries({ queryKey: ["inventory-products"] }), cache.invalidateQueries({ queryKey: PUBLIC_CATALOG_QUERY_KEY })]); onSaved(message); },
    onError: e => setError(e instanceof Error ? ("issues" in e ? "Comprueba el nombre, el tipo de prenda, el precio y las existencias." : e.message) : "No pudimos guardar la prenda."),
  });
  return <section className="inv-editor" aria-labelledby="inv-editor-title">
    <div className="inv-editor-heading"><div><p className="inv-eyebrow">FICHA DE ARCHIVO</p><h2 id="inv-editor-title" tabIndex={-1} ref={heading}>{row ? "EDITAR PRENDA" : "NUEVA PRENDA"}</h2></div><Button variant="editorial" onClick={onClose} disabled={mutation.isPending} aria-label="Cerrar editor"><X size={22}/></Button></div>
    <form onSubmit={e => { e.preventDefault(); setError(""); mutation.mutate(new FormData(e.currentTarget)); }}>
      <fieldset disabled={mutation.isPending || loadingPhotos || photoFailed}>
        <div className="inv-form-grid">
          <label className="inv-wide">Nombre de la prenda<input name="name" required maxLength={160} defaultValue={row?.name} /></label>
          <label>Categoría<Select value={category} onValueChange={v => { setCategory(v); setSub(""); }}><SelectTrigger aria-label="Categoría"><SelectValue/></SelectTrigger><SelectContent className="inv-popover">{["hombre","mujer","ninos","deportes","accesorios"].map(c => <SelectItem key={c} value={c}>{CATEGORY_LABELS[c as keyof typeof CATEGORY_LABELS].es}</SelectItem>)}</SelectContent></Select></label>
          <label>Tipo de prenda<Select value={sub} onValueChange={setSub}><SelectTrigger aria-label="Tipo de prenda"><SelectValue placeholder="Selecciona un tipo"/></SelectTrigger><SelectContent className="inv-popover">{NAV_SUBS[category]?.flatMap(g => g.items).map(i => <SelectItem key={i.slug} value={i.slug}>{i.es}</SelectItem>)}</SelectContent></Select></label>
          <label>Marca<input name="brand" maxLength={160} defaultValue={row?.brand}/></label>
          <label>Precio<input name="price" type="number" required min="0" step="0.01" defaultValue={row?.price}/></label>
          <label>Existencias<input name="stock" type="number" required min="0" step="1" defaultValue={row?.stock ?? 0}/></label>
          <label>Tallas disponibles<input name="sizes" defaultValue={row?.sizes.join(", ")} placeholder="S, M, L o 30, 32, 34"/><small>Separa las tallas con comas.</small></label>
          <label className="inv-wide">Descripción<textarea name="description" rows={4} maxLength={5000} defaultValue={row?.description}/></label>
        </div>
        <div className="inv-photo-heading"><h3>FOTOGRAFÍAS</h3><span>{photos.length}/{MAX_IMAGES}</span></div>
        <p className="inv-help">JPG, PNG o WebP · 10 MB por foto. La primera es la portada. Puedes guardar sin fotos.</p>
        <label className="inv-upload"><ImagePlus size={25}/><span>Agregar varias fotos</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label="Agregar varias fotos" onChange={e => {
          const files = Array.from(e.target.files ?? []); e.target.value = "";
          if (photos.length + files.length > MAX_IMAGES) { setError(`Puedes añadir hasta ${MAX_IMAGES} fotos por prenda.`); return; }
          const invalid = files.map(imageFileError).find(Boolean);
          if (invalid) { setError(invalid); return; }
          setError(""); setPhotos(prev => [...prev, ...files.map(file => { const src = URL.createObjectURL(file); blobs.current.push(src); return { key: crypto.randomUUID(), src, file }; })]);
        }}/></label>
        <div className="inv-photos">{photos.map((photo, i) => <div className="inv-photo" key={photo.key}>
          <img src={photo.src} alt={`Foto ${i + 1} de la prenda`} width="180" height="220"/>
          {i === 0 && <span className="inv-cover">PORTADA</span>}
          <div><Button type="button" variant="editorial" aria-label={`Quitar foto ${i + 1}`} onClick={() => setPhotos(photos.filter(p => p.key !== photo.key))}><X size={16}/></Button>{i > 0 && <Button type="button" variant="editorial" aria-label={`Usar foto ${i + 1} como portada`} onClick={() => setPhotos([photo, ...photos.filter(p => p.key !== photo.key)])}><ArrowUp size={16}/></Button>}</div>
        </div>)}</div>
      </fieldset>
      {loadingPhotos && <p role="status">Cargando fotografías…</p>}
      {error && <p className="inv-error" role="alert">{error}</p>}
      <div className="inv-editor-actions"><Button type="button" variant="editorial" onClick={onClose} disabled={mutation.isPending}>Cancelar</Button><Button type="submit" variant="editorial" className="inv-primary" disabled={mutation.isPending || loadingPhotos || photoFailed}>{mutation.isPending ? "Guardando prendas y fotos…" : "Guardar prenda"}</Button></div>
    </form>
  </section>;
}
