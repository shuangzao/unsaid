import type { MetadataRoute } from 'next'
import data from '../src/data/campuses.json'

const SITE = 'https://unsaid.invitnesia.com'

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ['', '/write', '/explore', '/campuses', '/rules', '/about', '/privacy', '/terms']
  return [
    ...routes.map((route) => ({ url: `${SITE}${route}`, changeFrequency: 'daily' as const, priority: route === '' ? 1 : 0.7 })),
    ...data.campuses.map((campus) => ({ url: `${SITE}/campuses/${campus.id}`, changeFrequency: 'daily' as const, priority: 0.6 })),
  ]
}
