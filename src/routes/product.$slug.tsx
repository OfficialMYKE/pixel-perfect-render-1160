import { Button } from "@/components/ui/button";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import SiteChrome from "@/components/ui/site-chrome";
import ProductCard from "@/components/ui/product-card";
import { getRelated, type Product } from "@/lib/products";
import { publicCatalogQueryOptions, useCatalog } from "@/lib/catalog-data";
import { getCategoryLabel, getSubLabel } from "@/lib/catalog";
import { useAuth } from "@/lib/auth";
import { currentPath, rememberNextPath } from "@/lib/auth-redirect";
import { useCart } from "@/lib/cart";
import { useLanguage } from "@/lib/i18n";
import { ShoppingCart } from "lucide-react";

export const Route = createFileRoute("/product/$slug")({
  loader: async ({ context, params }) => {
    const catalog = await context.queryClient.query(publicCatalogQueryOptions());
    const product = catalog.find((p) => p.slug === params.slug);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    const product = loaderData?.product;
    return {
      meta: [
        {
          property: "og:title",
          content: product
            ? `${product.name.en} — Authentic Vintage Store`
            : "Authentic Vintage Store",
        },
        {
          property: "og:description",
          content: product?.description.en ?? "Vintage streetwear archive.",
        },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        {
          title: product
            ? `${product.name.en} — Authentic Vintage Store`
            : "Authentic Vintage Store",
        },
        product
          ? { name: "description", content: product.description.en }
          : { name: "description", content: "Authentic Vintage Store vintage streetwear." },
      ],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { product: productFromLoader } = Route.useLoaderData();
  const product: Product = productFromLoader;
  const catalog = useCatalog();
  const { lang } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();
  const addedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [imageIdx, setImageIdx] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setImageIdx(0);
    setSize(null);
    setAdded(false);
    setError(false);
    return () => clearTimeout(addedTimer.current);
  }, [product.slug]);
  const related = getRelated(product, 4, catalog);
  const needsSize = product.sizes.length > 1;

  const needsLogin = !authLoading && !user;

  const handleAdd = () => {
    if (product.stock === 0 || authLoading) return;
    if (!user) {
      rememberNextPath(currentPath());
      void navigate({ to: "/login" });
      return;
    }
    if (needsSize && !size) {
      setError(true);
      return;
    }
    add(product.slug, size ?? product.sizes[0] ?? "M");
    setError(false);
    setAdded(true);
    clearTimeout(addedTimer.current);
    addedTimer.current = setTimeout(() => setAdded(false), 2000);
  };

  return (
    <SiteChrome>
      <div className="page">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/shop">{lang === "es" ? "Tienda" : "Shop"}</Link>
          <span aria-hidden="true"> / </span>
          <Link to="/shop/$category" params={{ category: product.category }}>
            {getCategoryLabel(product.category, lang)}
          </Link>
          <span aria-hidden="true"> / </span>
          <Link to="/shop/$category/$sub" params={{ category: product.category, sub: product.sub }}>
            {getSubLabel(product.category, product.sub, lang)}
          </Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{product.name[lang]}</span>
        </nav>

        <div className="pdp">
          <div className="pdp__gallery">
            <div className="pdp__main-img">
              <img
                src={product.images[imageIdx] ?? product.images[0]}
                alt={product.name[lang]}
                width={768}
                height={1024}
              />
              {product.tags.includes("sale") && (
                <span className="pcard__badge pcard__badge--sale">SALE</span>
              )}
              {product.tags.includes("new") && !product.tags.includes("sale") && (
                <span className="pcard__badge pcard__badge--new">NEW</span>
              )}
            </div>
            {product.images.length > 1 && (
              <div
                className="pdp__thumbs"
                role="group"
                aria-label={lang === "es" ? "Imágenes de la prenda" : "Product images"}
              >
                {product.images.map((img, i) => (
                  <Button
                    variant="editorial"
                    size="editorial"
                    key={i}
                    className={`pdp__thumb ${imageIdx === i ? "is-active" : ""}`}
                    onClick={() => setImageIdx(i)}
                    aria-label={`${lang === "es" ? "Imagen" : "Image"} ${i + 1}`}
                    aria-pressed={imageIdx === i}
                  >
                    <img src={img} alt="" width={96} height={128} />
                  </Button>
                ))}
              </div>
            )}
          </div>

          <div className="pdp__info">
            <p className="pdp__brand">{product.brand}</p>
            <h1 className="pdp__name">{product.name[lang]}</h1>
            <p className="pdp__price">
              <span>${product.price}</span>
              {product.compareAt && <s>${product.compareAt}</s>}
            </p>

            <div className="pdp__sizes">
              <p className="pdp__sizes-label" id="size-label">
                {lang === "es" ? "Talla" : "Size"}
                {size && `: ${size}`}
                {needsSize && !size && <span aria-hidden="true"> *</span>}
              </p>
              <div className="pdp__size-list" role="group" aria-labelledby="size-label">
                {product.sizes.map((s) => (
                  <Button
                    variant="editorial"
                    size="editorial"
                    key={s}
                    className={`size-btn ${size === s ? "is-active" : ""}`}
                    onClick={() => {
                      setSize(s);
                      setError(false);
                    }}
                    aria-pressed={size === s}
                  >
                    {s}
                  </Button>
                ))}
              </div>
              {error && (
                <p className="pdp__error" role="alert">
                  {lang === "es" ? "Selecciona una talla." : "Please select a size."}
                </p>
              )}
            </div>

            {typeof product.stock === "number" && (
              <p
                className={`pdp__stock ${product.stock > 0 && product.stock <= 3 ? "pdp__stock--low" : ""}`}
                role="status"
              >
                {product.stock === 0
                  ? lang === "es"
                    ? "Agotado"
                    : "Sold out"
                  : product.stock <= 3
                    ? lang === "es"
                      ? `Solo quedan ${product.stock}`
                      : `Only ${product.stock} left`
                    : lang === "es"
                      ? `${product.stock} disponibles`
                      : `${product.stock} in stock`}
              </p>
            )}

            <Button
              variant="editorial"
              size="editorial"
              className="btn btn--primary pdp__add"
              onClick={handleAdd}
              disabled={product.stock === 0}
            >
              {product.stock === 0
                ? lang === "es"
                  ? "Agotado"
                  : "Sold out"
                : needsLogin
                  ? lang === "es"
                    ? "Inicia sesión para añadir"
                    : "Sign in to add to cart"
                  : added
                    ? lang === "es"
                      ? "Añadido ✓"
                      : "Added ✓"
                    : lang === "es"
                      ? "Añadir al carrito"
                      : "Add to cart"}
              {product.stock !== 0 && <ShoppingCart size={18} aria-hidden="true" />}
            </Button>

            <dl className="pdp__meta">
              <div>
                <dt>{lang === "es" ? "Condición" : "Condition"}</dt>
                <dd>{product.condition}</dd>
              </div>
              <div>
                <dt>{lang === "es" ? "Categoría" : "Category"}</dt>
                <dd>{getCategoryLabel(product.category, lang)}</dd>
              </div>
            </dl>

            <p className="pdp__desc">{product.description[lang]}</p>

            <ul className="pdp__notes">
              <li>
                {lang === "es"
                  ? "Autenticidad garantizada en cada pieza"
                  : "Every piece authenticated"}
              </li>
              <li>
                {lang === "es"
                  ? "Envío gratis en pedidos mayores a $150"
                  : "Free shipping on orders over $150"}
              </li>
              <li>{lang === "es" ? "Devoluciones dentro de 14 días" : "Returns within 14 days"}</li>
            </ul>
          </div>
        </div>

        {related.length > 0 && (
          <section className="related" aria-labelledby="related-title">
            <h2 id="related-title" className="related__title">
              {lang === "es" ? "También te puede gustar" : "You may also like"}
            </h2>
            <div className="product-grid">
              {related.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </SiteChrome>
  );
}
