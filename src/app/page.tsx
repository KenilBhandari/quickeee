import { ListingClient } from "@/views/ListingClient";

/**
 * Listing route (Server Component).
 * Simulates the catalogue fetch: a ~750ms pause lets loading.tsx show the
 * skeleton, and `?fail=1` throws into error.tsx so the failure + retry
 * state can be demoed. Products are static data; all interactivity
 * (search/sort/filter/wishlist) lives in ListingClient.
 * Next 16: searchParams is a Promise — await it (see node_modules docs).
 */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  if (params.fail === "1") {
    throw new Error("Mock catalogue load failed (fail=1)");
  }
  await new Promise((resolve) => setTimeout(resolve, 750));
  return <ListingClient initialSavedOnly={params.saved === "1"} />;
}
