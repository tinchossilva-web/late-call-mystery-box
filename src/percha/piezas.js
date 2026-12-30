// Orden en el caño y en el catálogo. `rack`: cuelga en el perchero. `sold`: agotada. `of`: otro color de esa prenda, se elige adentro.
export const PIEZAS = [
  { id: 'negra', name: 'Remera teléfonos', color: 'Negra', dark: true, rack: true, sold: 'Agotada' },
  { id: 'blanca', name: 'Remera teléfonos', color: 'Blanca', of: 'negra', sold: 'Agotada' },
  { id: 'hoodie', name: 'Zip hoodie rosa', rack: true },
  { id: 'goat', name: 'Camiseta GOAT', rack: true, sold: 'Agotada' },
  { id: 'visor', name: 'Remera visor', dark: true, sold: 'Agotada' },
  { id: 'trio', name: 'Remera trío', sold: 'Agotada' },
  { id: 'campera-marron', name: 'Campera marrón', sold: 'Agotada' },
  { id: 'buzo-negro', name: 'Buzo 1978', color: 'Negro', dark: true, sold: 'Agotado' },
  { id: 'buzo-blanco', name: 'Buzo 1978', color: 'Blanco', of: 'buzo-negro', sold: 'Agotado' },
];
