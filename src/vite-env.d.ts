/// <reference types="vite/client" />

// Files Vite hands over as text or a data URL.
declare module "*?raw" {
  const text: string;
  export default text;
}
declare module "*?inline" {
  const url: string;
  export default url;
}
