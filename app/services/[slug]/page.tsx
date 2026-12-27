import { catalog } from "@/lib/model";
import Detail from "@/components/detail";
export const dynamicParams = false;
export const generateStaticParams = () => catalog.map(({ slug }) => ({ slug }));
type Params = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Params) {
  const { slug } = await params,
    s = catalog.find((s) => s.slug === slug)!;
  return { title: s.name, description: s.description };
}
export default async function Page({ params }: Params) {
  return <Detail slug={(await params).slug} />;
}
