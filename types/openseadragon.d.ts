// openseadragon levert geen eigen types; we gebruiken een klein deel van de API.
declare module 'openseadragon' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const OpenSeadragon: any
  export default OpenSeadragon
}
