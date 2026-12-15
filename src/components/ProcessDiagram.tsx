import { useEffect, useRef, useState } from "react";
import NavigatedViewer from "bpmn-js/lib/NavigatedViewer";

interface Canvas {
  viewbox(): { inner: { width: number; height: number } };
  resized(): void;
  zoom(level: "fit-viewport"): void;
}

export function ProcessDiagram({ xml }: { xml: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const viewer = new NavigatedViewer({ container: container.current! });
    setError(null);
    viewer
      .importXML(xml)
      .then(({ warnings }) => {
        if (warnings.length) throw new Error(warnings.join("; "));
        // Size the box to the diagram's aspect ratio so it fills the width without empty space.
        const canvas = viewer.get("canvas") as Canvas;
        const { inner } = canvas.viewbox();
        const box = container.current!;
        box.style.height = `${Math.round((box.clientWidth * inner.height) / inner.width) + 40}px`;
        canvas.resized();
        canvas.zoom("fit-viewport");
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
    return () => viewer.destroy();
  }, [xml]);

  return (
    <div>
      {error && <div className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">BPMN render failed: {error}</div>}
      <div ref={container} className="w-full rounded-xl border border-slate-200 bg-white" />
    </div>
  );
}
