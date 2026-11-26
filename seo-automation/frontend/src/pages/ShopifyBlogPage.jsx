/** Legacy import — routes use <Navigate to="/shopify" /> in App.jsx */
import { Navigate } from 'react-router-dom'

export default function ShopifyBlogPage() {
  return <Navigate to="/shopify" replace />
}