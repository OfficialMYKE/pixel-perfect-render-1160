import { useState } from "react";
import { Link, getRouteApi, ClientOnly } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Search, Package, Pencil, Trash2, ArrowLeft, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { signOutFirebase } from "@/lib/firebase-auth-client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { listInventory, inventoryAccess, deleteInventory } from "@/lib/inventory.functions";
import { IMAGE_BUCKET } from "@/lib/inventory";
import { PUBLIC_CATALOG_QUERY_KEY } from "@/lib/catalog-data";
import { getCategoryLabel, getSubLabel } from "@/lib/catalog";
import InventoryAccess from "./inventory-access";
import ProductEditor from "./product-editor";
const route = getRouteApi("/inventory");
type Row = Tables<"inventory_products">;
export default function InventoryPage() {
  return <div className="inv-page"><header className="inv-topbar"><Link to="/" className="inv-wordmark">AVNYC<span>®</span></Link><span>GESTIÓN DEL ARCHIVO</span><Link to="/"><ArrowLeft size={15}/>Volver a la tienda</Link></header>
    <main className="inv-main"><p className="inv-eyebrow">AUTHENTIC VINTAGE STORE / OPERACIONES</p><h1>INVENTARIO<span>.</span></h1><p className="inv-intro">Cada pieza, en su lugar. Gestiona tus prendas y su historia.</p><ClientOnly fallback={<p role="status">Comprobando acceso…</p>}><InventorySession/></ClientOnly></main></div>;
}
function InventorySession() {
  const cache = useQueryClient();
  const check = useServerFn(inventoryAccess);
  const session = useQuery({ queryKey: ["inventory-session"], queryFn: async () => { const { data, error } = await supabase.auth.getUser(); if (error && error.name !== "AuthSessionMissingError") throw new Error("No pudimos comprobar la sesión."); return data.user; }, retry: false });
  const access = useQuery({ queryKey: ["inventory-access", session.data?.id], queryFn: () => check(), enabled: Boolean(session.data), retry: false });
  const logout = useMutation({ mutationFn: async () => { await cache.cancelQueries(); cache.clear(); const [{ error }] = await Promise.all([supabase.auth.signOut(), signOutFirebase()]); if (error) throw new Error("No pudimos cerrar la sesión."); await cache.invalidateQueries({ queryKey: ["inventory-session"] }); } });
  if (session.isPending) return <p role="status">Comprobando acceso…</p>;
  if (session.error) return <div className="inv-empty"><p role="alert">{session.error.message}</p><Button variant="editorial" onClick={() => session.refetch()}>Reintentar</Button></div>;
  if (!session.data) return <InventoryAccess/>;
  return <><div className="inv-session"><span>{session.data.email}</span><Button variant="editorial" onClick={() => logout.mutate()} disabled={logout.isPending}><LogOut size={15}/>Cerrar sesión</Button></div>
    {logout.error && <p role="alert">{logout.error.message}</p>}
    {access.isPending ? <p role="status">Comprobando permisos…</p> : access.error ? <div className="inv-empty"><p role="alert">{access.error.message}</p><Button variant="editorial" onClick={() => access.refetch()}>Reintentar permisos</Button></div> : access.data ? <InventoryManager/> : <section className="inv-empty"><Package size={35}/><h2>ACCESO RESTRINGIDO</h2><p>Esta cuenta no tiene permiso para gestionar el inventario. Entra con el correo del administrador autorizado.</p></section>}
  </>;
}
function InventoryManager() {
  const search = route.useSearch(); const navigate = route.useNavigate();
  const cache = useQueryClient(); const list = useServerFn(listInventory); const remove = useServerFn(deleteInventory);
  const q = search.q ?? ""; const page = Math.max(0, search.page ?? 0);
  const [editor, setEditor] = useState<Row | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [message, setMessage] = useState("");
  const query = useQuery({ queryKey: ["inventory-products", q, page], queryFn: () => list({ data: { q, page } }), retry: false });
  const deletion = useMutation({ mutationFn: async (row: Row) => {
    await remove({ data: { id: row.id, updatedAt: row.updated_at } });
    if (row.images.length) { const { error } = await supabase.storage.from(IMAGE_BUCKET).remove(row.images); if (error) return "Prenda eliminada. Algunas fotos no pudieron borrarse del almacenamiento."; }
    return "Prenda eliminada correctamente.";
  }, onSuccess: async msg => { setDeleting(null); setMessage(msg); await Promise.all([cache.invalidateQueries({ queryKey: ["inventory-products"] }), cache.invalidateQueries({ queryKey: PUBLIC_CATALOG_QUERY_KEY })]); if (page > 0 && query.data?.rows.length === 1) await navigate({ to: ".", search: { ...(q ? { q } : {}), page: page - 1 } }); } });
  return <>
    <div className="inv-toolbar"><form key={q} onSubmit={e => { e.preventDefault(); const value = String(new FormData(e.currentTarget).get("q")).trim(); navigate({ to: ".", search: value ? { q: value } : {} }); }}><Search size={18}/><input name="q" aria-label="Buscar prendas por nombre" defaultValue={q} placeholder="Buscar prendas por nombre…" maxLength={160}/><Button variant="editorial" type="submit">Buscar</Button></form><Button variant="editorial" className="inv-primary" onClick={() => { setEditor(null); setMessage(""); }} disabled={editor !== undefined}><Plus size={18}/>Nueva prenda</Button></div>
    <p className="inv-note">Inventario conectado al catálogo público: al guardar aquí, la prenda aparece en la tienda y la página principal en unos minutos.</p>
    {message && <p className="inv-notice" role="status">{message}</p>}
    {editor !== undefined && <ProductEditor key={editor?.id ?? "new"} row={editor} onClose={() => setEditor(undefined)} onSaved={msg => { setEditor(undefined); setMessage(msg); }}/>}
    <div className="inv-list-heading"><h2>PRENDAS DEL ARCHIVO</h2><span>{query.data?.count ?? "—"} resultados</span></div>
    {query.isPending ? <p role="status">Cargando inventario…</p> : query.error ? <div className="inv-empty"><p role="alert">{query.error.message}</p><Button variant="editorial" onClick={() => query.refetch()}>Reintentar carga</Button></div> : !query.data.rows.length ? <section className="inv-empty"><Package size={40}/><h3>{q ? "SIN COINCIDENCIAS" : "TU ARCHIVO EMPIEZA AQUÍ"}</h3><p>{q ? "No encontramos prendas con ese nombre." : "Agrega tu primera prenda con su precio, tallas y fotografías."}</p>{q && <Button variant="editorial" onClick={() => navigate({ to: ".", search: {} })}>Limpiar búsqueda</Button>}</section> : <div className="inv-list">{query.data.rows.map(row => <article key={row.id} className="inv-row"><InventoryThumbnail row={row}/><div className="inv-row-copy"><p>{getCategoryLabel(row.category, "es")} / {getSubLabel(row.category, row.sub, "es")}</p><h3>{row.name}</h3><span>{row.brand || "Sin marca"} · {row.sizes.join(" / ") || "Sin tallas"}</span></div><div className="inv-row-facts"><strong>{row.price.toFixed(2)}</strong><span>{row.stock} en stock · {row.images.length} fotos</span></div><div className="inv-row-actions"><Button variant="editorial" aria-label={`Editar ${row.name}`} disabled={editor !== undefined} onClick={() => { setEditor(row); setMessage(""); }}><Pencil size={17}/></Button><Button variant="editorial" aria-label={`Eliminar ${row.name}`} disabled={editor !== undefined} onClick={() => { deletion.reset(); setDeleting(row); }}><Trash2 size={17}/></Button></div></article>)}</div>}
    {query.data && query.data.count > 24 && <nav className="inv-pagination" aria-label="Páginas de inventario"><Button variant="editorial" disabled={page === 0} onClick={() => navigate({ to: ".", search: { ...(q ? { q } : {}), page: page - 1 } })}>Anterior</Button><span>Página {page + 1}</span><Button variant="editorial" disabled={(page + 1) * 24 >= query.data.count} onClick={() => navigate({ to: ".", search: { ...(q ? { q } : {}), page: page + 1 } })}>Siguiente</Button></nav>}
    <AlertDialog open={Boolean(deleting)} onOpenChange={open => { if (!open && !deletion.isPending) setDeleting(null); }}><AlertDialogContent className="inv-confirm"><AlertDialogHeader><AlertDialogTitle>¿Eliminar esta prenda?</AlertDialogTitle><AlertDialogDescription>Se eliminará «{deleting?.name}» y sus fotos. Esta acción no se puede deshacer.</AlertDialogDescription></AlertDialogHeader>{deletion.error && <p role="alert">{deletion.error.message}</p>}<AlertDialogFooter><AlertDialogCancel disabled={deletion.isPending}>Cancelar</AlertDialogCancel><Button variant="editorial" className="inv-primary" disabled={deletion.isPending} onClick={() => deleting && deletion.mutate(deleting)}>{deletion.isPending ? "Eliminando…" : "Eliminar prenda"}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}
function InventoryThumbnail({ row }: { row: Row }) {
  const path = row.images[0];
  const query = useQuery({ queryKey: ["inventory-image", path], enabled: Boolean(path), staleTime: 30 * 60 * 1000, queryFn: async () => { const { data, error } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrl(path!, 3600); if (error) throw error; return data.signedUrl; } });
  return <div className="inv-thumbnail">{query.data ? <img src={query.data} alt={row.name} width="80" height="100" loading="lazy"/> : <Package size={23} aria-label={query.error ? "Foto no disponible" : "Sin portada"}/>}</div>;
}
