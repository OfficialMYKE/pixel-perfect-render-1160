import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { invalidatePublicCatalogCache } from "./catalog.functions";
import { inventorySchema } from "./inventory";

export const inventoryAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error) throw new Error("No pudimos comprobar tus permisos.");
    return data === true;
  });

export const listInventory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ q: z.string().max(160), page: z.number().int().min(0) }))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("No tienes permiso para gestionar el inventario.");
    let query = context.supabase.from("inventory_products").select("*", { count: "exact" }).order("created_at", { ascending: false }).order("id");
    const q = data.q.replace(/[%_\\]/g, "").trim();
    if (q) query = query.ilike("name", `%${q}%`);
    const result = await query.range(data.page * 24, data.page * 24 + 23);
    if (result.error) throw new Error("No pudimos cargar las prendas. Inténtalo de nuevo.");
    return { rows: result.data, count: result.count ?? 0 };
  });

export const saveInventory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), updatedAt: z.string().optional(), product: inventorySchema }))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("No tienes permiso para guardar prendas.");
    if (data.product.images.some(path => !path.startsWith(`${data.id}/`))) throw new Error("Las fotos deben pertenecer a esta prenda.");
    const result = data.updatedAt
      ? await context.supabase.from("inventory_products").update(data.product).eq("id", data.id).eq("updated_at", data.updatedAt).select("id").maybeSingle()
      : await context.supabase.from("inventory_products").insert({ ...data.product, id: data.id }).select("id").single();
    if (result.error) throw new Error("No pudimos guardar la prenda. Tus cambios siguen en el formulario.");
    if (!result.data) throw new Error("Esta prenda cambió o fue eliminada. Recarga el inventario antes de editarla.");
    invalidatePublicCatalogCache();
    return result.data;
  });

export const deleteInventory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), updatedAt: z.string() }))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("No tienes permiso para eliminar prendas.");
    const result = await context.supabase.from("inventory_products").delete().eq("id", data.id).eq("updated_at", data.updatedAt).select("id").maybeSingle();
    if (result.error) throw new Error("No pudimos eliminar la prenda.");
    if (!result.data) throw new Error("La prenda cambió. Recarga el inventario y vuelve a intentarlo.");
    invalidatePublicCatalogCache();
    return result.data;
  });
