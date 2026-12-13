import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/shop/product-card";
import { ShopControls } from "@/components/shop/shop-controls";
import { ShopEmptyState } from "@/components/shop/shop-empty-state";
import { getShopData } from "@/lib/shop/data";
import { matchesQuery, normalizeQuery } from "@/lib/shop/search";
import { parseInStock, parseSort, sortProducts } from "@/lib/shop/sort";
import { BundleShelf } from "@/components/shop/bundle-shelf";
import { DeliveryNote } from "@/components/shop/delivery-note";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ category?: string; q?: string; sort?: string; stock?: string }>;

const base: Metadata = {
  title: "Buy frozen fish, turkey and chicken in Lagos | Fish Guy",
  description: "Order frozen fish, turkey and chicken online and get cold delivery across Lagos. Pay securely with Paystack.",
  alternates: { canonical: "/shop" },
};

/** Search result pages are for people, not for Google: keep them out of the index. */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { q } = await searchParams;
  return normalizeQuery(q) ? { ...base, robots: { index: false, follow: true } } : base;
}

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = normalizeQuery(params.q);
  const sort = parseSort(params.sort);
  const inStock = parseInStock(params.stock);
  const { products, categories, hasAny, addOns } = await getShopData(params.category, q, { sort, inStock });
  const selected = categories.find((c) => c.slug === params.category);
  const searching = q.length > 0;
  const narrowed = searching || inStock || !!selected;
  // While searching, add-ons that match are shown with the other results instead of in their own section.
  const addOnMatches = searching ? addOns.filter((p) => matchesQuery(p, q) && (!inStock || p.stockQty > 0)) : [];
  const results = searching ? sortProducts([...products, ...addOnMatches], sort) : products;

  return (
    <main className="page-width shop-listing-page">
      <p className="eyebrow">FISH GUY · FROZEN FOOD, LAGOS</p>
      <div className="shop-listing-heading">
        <div>
          {searching ? (
            <>
              <h1>Search results</h1>
              <p>for “{q}”</p>
            </>
          ) : (
            <>
              <h1>{selected?.label ?? "Shop frozen food"}</h1>
              <p>Prices are per kg. Delivery across Lagos and selected Ogun campuses.</p>
            </>
          )}
        </div>
        {searching ? <Link href="/shop" className="text-link">Clear search</Link> : <Link href="/" className="text-link">Back to home</Link>}
      </div>
      <DeliveryNote />
      {!selected && !searching && <BundleShelf />}
      {(categories.length > 0 || addOns.length > 0) && (
        <nav className="shop-filter-list" aria-label="Product categories">
          <Link href="/shop" aria-current={!selected && !searching ? "page" : undefined}>All products</Link>
          {categories.map((c) => (
            <Link href={`/category/${c.slug}`} aria-current={selected?.slug === c.slug ? "page" : undefined} key={c.slug}>{c.label}</Link>
          ))}
          {addOns.length > 0 && !searching && <Link href="/shop#add-ons" className="filter-addons">Add-ons</Link>}
        </nav>
      )}
      {hasAny && (
        <ShopControls
          basePath="/shop"
          keep={{ ...(searching ? { q } : {}), ...(selected ? { category: selected.slug } : {}) }}
          sort={sort}
          inStock={inStock}
          shown={results.length}
        />
      )}
      <section id="products" aria-label="Products">
        {results.length > 0 ? (
          <div className="product-grid">{results.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        ) : searching ? (
          <ShopEmptyState
            title={`Nothing matches “${q}”`}
            description={inStock ? "Nothing in stock matches. Turn off “In stock only”, check the spelling, or see everything we have." : "Check the spelling, try one word such as fish or chicken, or see everything we have."}
            actionHref="/shop"
            actionLabel="See all products"
          />
        ) : (
          <ShopEmptyState
            title={narrowed ? "Nothing to show here" : hasAny ? "Nothing in this category" : "Stock is being updated"}
            description={narrowed ? "Try another category, or turn off “In stock only”." : hasAny ? "Try another category or see everything we have." : "Products will appear here as soon as they are in stock."}
            actionHref={hasAny ? "/shop" : "/"}
            actionLabel={hasAny ? "See all products" : "Back to home"}
          />
        )}
      </section>
      {addOns.length > 0 && !selected && !searching && (
        <section id="add-ons" className="addon-section" aria-label="Add-ons">
          <h2>Add-ons</h2>
          <p>Ponmo, plantain and more. Add them to any order.</p>
          <div className="product-grid">{addOns.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </main>
  );
}
