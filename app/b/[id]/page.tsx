import { Suspense } from "react";
import ExcalidrawEditor from "@/components/ExcalidrawEditor";

export default function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="loading-screen">
          <span className="spinner" />
          Cargando tablero…
        </div>
      }
    >
      <Board params={params} />
    </Suspense>
  );
}

async function Board({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ExcalidrawEditor sceneId={id} />;
}
