// The three fictional partners shipped as Example runs. Files live in ../samples/.

export interface Partner {
  id: "zentrio" | "lumora" | "kestrel";
  name: string;
  category: string;
  file: string;
  kind: "text" | "pdf";
  tagline: string;
}

export const PARTNERS: Partner[] = [
  { id: "zentrio", name: "Zentrio TV", category: "Video streaming", file: "zentrio-tv.openapi.yaml", kind: "text", tagline: "OpenAPI 3.1, almost complete" },
  { id: "lumora", name: "Lumora Learn", category: "Online courses", file: "lumora-learn.openapi.yaml", kind: "text", tagline: "OpenAPI 3.0, fully async" },
  { id: "kestrel", name: "Kestrel Shield", category: "Antivirus", file: "kestrel-shield-guide.pdf", kind: "pdf", tagline: "Legacy PDF integration guide" },
];
