export interface CatalogProduct {
  id: string
  name: string
  priceSatang: number
  available: boolean
}

const catalogProducts: CatalogProduct[] = [
  { id: 'notebook', name: 'สมุดบันทึก', priceSatang: 12900, available: true },
  { id: 'pen', name: 'ปากกาสีน้ำเงิน', priceSatang: 2500, available: false },
]

export function getCatalogProducts(
  available?: boolean,
): CatalogProduct[] {
  if (available === undefined) {
    return catalogProducts
  }

  return catalogProducts.filter((product) => product.available === available)
}
