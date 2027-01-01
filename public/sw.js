const CACHE_PREFIX = "festikivu-pwa-"
const CACHE_VERSION = `${CACHE_PREFIX}v1`
const OFFLINE_CACHE = `${CACHE_PREFIX}offline-v1`
const OFFLINE_URL = "/offline.html"
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/icons/festikivu-192.png",
  "/icons/festikivu-512.png",
  "/icons/festikivu-maskable-512.png",
]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(OFFLINE_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION && key !== OFFLINE_CACHE)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET") return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offlinePage = await caches.match(OFFLINE_URL)
        return offlinePage || new Response("FESTIKIVU est hors connexion.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        })
      }),
    )
    return
  }

  const isVersionedAsset = url.pathname.startsWith("/_next/static/")
  const isPwaAsset = url.pathname.startsWith("/icons/") || url.pathname === "/brand/festikivu-logo.png"
  if (!isVersionedAsset && !isPwaAsset) return

  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const cached = await cache.match(request)
      if (cached) return cached

      const response = await fetch(request)
      if (response.ok) await cache.put(request, response.clone())
      return response
    }),
  )
})
