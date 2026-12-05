import { useEffect } from 'react'
import type { RefObject } from 'react'

// How the public pages (landing, Privacy Policy, Terms) move around.
// App.tsx provides these, so these pages don't need to know how pages work.
export type PublicNav = {
  // True when someone is logged in (they can still open the Privacy Policy
  // and Terms); the header then offers "Go to Dashboard" instead.
  loggedIn: boolean
  onLogIn: () => void // for a logged-in user, this goes to the Dashboard
  onGetStarted: () => void // goes to Sign up
  // Back to the landing page; with a section id ('features'), scrolls to it.
  onHome: (sectionId?: string) => void
  onPrivacy: () => void
  onTerms: () => void
}

// The landing page's sections that the menus link to.
export const SECTION_LINKS = [
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'security', label: 'Security' },
]

// Gentle fade-in on scroll: every element inside `container` with the class
// "mk-reveal" fades and slides in the first time it comes into view.
// (People who turn on "reduce motion" in their system settings get no
// movement: see marketing.css.)
export function useRevealOnScroll(container: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = container.current
    if (!root) return
    const elements = Array.from(root.querySelectorAll<HTMLElement>('.mk-reveal'))

    // Very old browsers: just show everything.
    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-visible'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target) // only animate once
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [container])
}
