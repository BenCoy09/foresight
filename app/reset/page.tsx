import ResetForm from "@/components/ResetForm";
export default function R({ searchParams }: { searchParams: { token?: string } }) { return <ResetForm token={searchParams.token || ""} />; }
