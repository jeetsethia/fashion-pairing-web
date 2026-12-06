export const PRODUCT_NAME = 'Closet Notes'
export const BRAND_MONOGRAM = PRODUCT_NAME.split(' ').map((word) => word.charAt(0)).join('')

export function Brand() {
  return <a className="brand" href="/" aria-label={`${PRODUCT_NAME} home`}>
    <span className="brand-mark">{BRAND_MONOGRAM.toLowerCase()}.</span>
    <span>{PRODUCT_NAME}<small>YOUR PERSONAL WARDROBE</small></span>
  </a>
}
