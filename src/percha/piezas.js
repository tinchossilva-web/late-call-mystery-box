// Orden en el caño y en el catálogo. `sold`: solo catálogo, agotada. `of`: otro color de esa prenda, se elige adentro.
export const PIEZAS = [
  { id: 'negra', name: 'Remera teléfonos', color: 'Negra', dark: true },
  { id: 'blanca', name: 'Remera teléfonos', color: 'Blanca', of: 'negra' },
  { id: 'hoodie', name: 'Zip hoodie rosa' },
  { id: 'goat', name: 'Camiseta GOAT' },
  { id: 'visor', name: 'Remera visor', dark: true, sold: 'Agotada' },
  { id: 'trio', name: 'Remera trío', sold: 'Agotada' },
  { id: 'campera', name: 'Campera negra', dark: true, sold: 'Agotada' },
  { id: 'buzo-gris', name: 'Buzo 1978', color: 'Gris', tone: 'gray', sold: 'Agotado' },
  { id: 'buzo-negro', name: 'Buzo 1978', color: 'Negro', dark: true, of: 'buzo-gris', sold: 'Agotado' },
  { id: 'buzo-blanco', name: 'Buzo 1978', color: 'Blanco', of: 'buzo-gris', sold: 'Agotado' },
];
