import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { keywordLandingContent, keywordTopicImages } from '../data/keywordLandings'
import WebsiteDesignPage from './WebsiteDesignPage'
import NotFoundPage from './NotFoundPage'

export default function KeywordLandingPage() {
  const { keywordSlug } = useParams()
  const page = keywordLandingContent(keywordSlug)

  useEffect(() => {
    if (!window.location.hash) return
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  }, [keywordSlug])

  if (!page) return <NotFoundPage />

  const images = keywordTopicImages(page.slug)
  const overlay = { title: page.title, lead: page.lead, images, sections: page.sections }

  return <WebsiteDesignPage family={page.family} overlay={overlay} />
}
