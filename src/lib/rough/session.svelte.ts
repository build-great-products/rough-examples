import type {
  FeatureId,
  RoughClient,
  RoughFeature,
  RoughSurface,
} from '@roughapp/feature'
import { untrack } from 'svelte'
import type { Attachment } from 'svelte/attachments'

import type { PublicRoughConfig } from './types.ts'

// One Rough client for an app, shared by all its Surfaces: each Surface's
// published Features, a way to mount one, and ways to build or edit one.
// The Rough docs ask for one client per project, account and user, so the
// app's layout makes one of these and its pages read it from context.
// Browser only: the SDK and the Surfaces load when `attach` runs.

type Sdk = typeof import('@roughapp/feature')

type Status = 'unconfigured' | 'loading' | 'ready' | 'error'

// The first Feature list can be empty while Rough is still loading, and
// there is no ready signal. After this long, an empty list is believable.
const SETTLE_MS = 5000

type Started<Key extends string> = {
  sdk: Sdk
  client: RoughClient
  surfaces: Record<Key, RoughSurface>
}

class RoughSession<Key extends string> {
  status = $state<Status>('loading')
  problem = $state('')
  // True once a list has come back non-empty or SETTLE_MS have passed.
  settled = $state(false)
  opening = $state(false)
  // Each Surface's published Features, newest first.
  features: Record<Key, RoughFeature[]>
  readonly config: PublicRoughConfig | null
  #started = $state.raw<Started<Key>>()
  readonly #loadSurfaces: () => Promise<Record<Key, RoughSurface>>
  // A draft per Surface from an earlier click, reused instead of saving
  // another each time: the SDK has no way to list or delete drafts.
  readonly #drafts = new Map<Key, FeatureId>()

  constructor(
    config: PublicRoughConfig | null,
    keys: readonly Key[],
    loadSurfaces: () => Promise<Record<Key, RoughSurface>>,
  ) {
    this.config = config
    this.#loadSurfaces = loadSurfaces
    this.features = $state(
      Object.fromEntries(keys.map((key) => [key, []])) as unknown as Record<
        Key,
        RoughFeature[]
      >,
    )
    if (config === null) {
      this.status = 'unconfigured'
    }
  }

  get ready(): boolean {
    return this.#started !== undefined
  }

  // Whether the signed-in user built this Feature.
  isMine = (feature: RoughFeature): boolean =>
    feature.owner.externalUserId !== undefined &&
    feature.owner.externalUserId === this.config?.externalUserId

  // An attachment for an element that lives as long as the app: starts the
  // client and follows every Surface's Features, and stops on detach.
  attach = (_element: HTMLElement) =>
    untrack(() => {
      if (this.config === null) {
        return
      }
      const settings = this.config
      let stopped = false
      let stop: (() => Promise<void>) | undefined
      const settle = setTimeout(() => (this.settled = true), SETTLE_MS)

      const start = async () => {
        const [sdk, surfaces] = await Promise.all([
          import('@roughapp/feature'),
          this.#loadSurfaces(),
        ])
        if (stopped) {
          return
        }
        const client = sdk.startRoughClient({
          projectId: settings.projectId,
          baseUrl: settings.gatewayOrigin,
          externalUserId: settings.externalUserId,
          externalAccountId: settings.externalAccountId,
          fetchUserToken: async () => {
            const response = await fetch(settings.tokenUrl, { method: 'POST' })
            if (!response.ok) {
              throw new Error(`Rough token request failed (${response.status})`)
            }
            return ((await response.json()) as { token: string }).token
          },
          onError: (error) => {
            console.error('Rough failed', error)
            this.status = 'error'
            this.problem = 'Could not connect to Rough.'
          },
        })
        const keys = Object.keys(surfaces) as Key[]
        const unsubscribes = keys.map((key) =>
          sdk.subscribeToRoughFeatures({
            client,
            surface: surfaces[key],
            onChange: (features) => {
              if (this.status === 'loading') {
                this.status = 'ready'
              }
              if (features.length > 0) {
                this.settled = true
              }
              if (features.some((f) => f.id === this.#drafts.get(key))) {
                this.#drafts.delete(key)
              }
              // Already published only, newest first.
              this.features[key] = features
            },
          }),
        )
        this.#started = { sdk, client, surfaces }
        this.status = 'ready'

        stop = async () => {
          this.#started = undefined
          for (const unsubscribe of unsubscribes) {
            unsubscribe()
          }
          await client.destroy()
        }
      }

      start().catch((error) => {
        console.error('Could not start Rough', error)
        this.status = 'error'
        this.problem = 'Could not start Rough.'
      })

      return () => {
        stopped = true
        clearTimeout(settle)
        void stop?.().catch((error) =>
          console.error('Could not stop Rough', error),
        )
      }
    })

  // An attachment that mounts one published Feature into its element.
  mount =
    (key: Key, featureId: FeatureId): Attachment<HTMLElement> =>
    (element) => {
      const started = this.#started
      if (started === undefined) {
        return
      }
      const mount = started.sdk.mountRoughFeature(element, {
        client: started.client,
        surface: started.surfaces[key],
        featureId,
      })
      return () => mount.unmount()
    }

  // Opens the full-screen Builder on a new draft (kept for the next click)
  // or, given an id, on an existing Feature.
  openBuilder = async (key: Key, featureId?: FeatureId) => {
    const started = this.#started
    if (started === undefined || this.opening) {
      return
    }
    const { sdk, client, surfaces } = started
    this.opening = true
    this.problem = ''
    try {
      let id = featureId ?? this.#drafts.get(key)
      if (id === undefined) {
        id = (await sdk.createRoughFeature({ client, surface: surfaces[key] }))
          .id
        this.#drafts.set(key, id)
      }
      await sdk.openRoughBuilder({
        client,
        surface: surfaces[key],
        featureId: id,
      })
    } catch (error) {
      console.error('Could not open the Rough Builder', error)
      this.problem = 'Could not open the Builder.'
    } finally {
      this.opening = false
    }
  }
}

export type { Status as RoughStatus }

export { RoughSession }
