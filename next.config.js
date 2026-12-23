const nextConfig = {
  // Het moment van de build, gelijk op de server en in de browser. Zo kan
  // een onderdeel met een einddatum (PromoBalk) al in de statische HTML weten
  // of het nog geldt, zonder dat de pagina na het laden verspringt.
  env: { NEXT_PUBLIC_GEBOUWD: String(Date.now()) },
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
}
module.exports = nextConfig
