"use client"

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import {
  Check,
  ChevronLeft,
  Download,
  Info,
  RefreshCw,
  Share,
  X,
} from "lucide-react"
import { Button, ButtonAnchor } from "@/components/ff/button"
import { accentCssVars, type AccentKey } from "@/lib/theme/accents"
import {
  buildFullSetKeepsakeInput,
  buildFullSetPreviewInput,
  buildSingleKeepsakeInput,
  type KeepsakeContext,
} from "@/lib/keepsakes/context"
import { keepsakeFilename } from "@/lib/keepsakes/filename"
import {
  FAMILY_CHOICE_LABELS,
  KEEPSAKE_CONTROLS,
  KEEPSAKE_PICKER_TITLE,
  NO_SHARE_SHEET_LINE,
} from "@/lib/keepsakes/labels"
import {
  preselectedStyle,
  stylesForPlan,
  type KeepsakeFamily,
  type KeepsakeStyleId,
  type KeepsakeStyleMeta,
  type FullSetStyleId,
  type SingleStyleId,
} from "@/lib/keepsakes/styles"
import type { PlanFeatures } from "@/lib/plans/registry"
import {
  browserShareCapability,
  canShareImageFiles,
  shareFile,
} from "@/lib/share/web-share"
import { cn } from "@/lib/utils"
import { KeepsakePreview, useImageSize } from "./keepsake-preview"

/**
 * "Make a keepsake" (design-direction → "Guest keepsake flow"; board §07/§08, §15/§16). One
 * screen, one choice: the family's five styles previewed on the guest's own photo(s) by the real
 * templates in the DOM, with the family's default preselected. On a Free event the family has
 * only its preselected style, so there is no picker (product.md §15.3.1).
 *
 * Bytes before the tap (architecture §7b): the selected style's JPEG is fetched when it is
 * selected (including the preselected one on open); a new selection aborts the previous fetch.
 * Share hands the bytes already held to `navigator.share` inside the tap. Save is always a plain
 * `?download=1` navigation, which in-app browsers handle. Prepared bytes live only in this
 * component's memory and are dropped when it closes.
 */

export type PickerPhoto = {
  id: string
  /** The display derivative (stage) and thumbnail derivative (style thumbnails). */
  displayUrl: string
  thumbnailUrl: string
  message: string | null
  downloadUrl: string | null
}

type Prep =
  | { status: "preparing"; key: string }
  | { status: "ready"; key: string; file: File }
  | { status: "failed"; key: string }

type Note = "saved" | "fullSetGone" | null

/**
 * The host's Full Set of one guest (decision D29): the picker opens on that guest's five, with no
 * "One photo" family, no originals row (the Photos tab has its own downloads), and the host's
 * owner-only route in place of the guest's.
 */
export type HostKeepsakeMode = {
  fullSetRoute: (style: FullSetStyleId) => string
  guestName: string
}

export function KeepsakePicker({
  token,
  eventName,
  accent,
  context,
  initialFamily,
  photo,
  fullSetPhotos,
  fullSetPreviewPhotos = null,
  host,
  features,
  onClose,
}: {
  token: string
  eventName: string
  accent: AccentKey
  /** Preview context: the event's name/date/hashtag/accent and the signed theme image URL. */
  context: KeepsakeContext
  initialFamily: KeepsakeFamily
  /** The photo for "One photo". */
  photo: PickerPhoto
  /** The session's five, in server (canonical) order, only while the Full Set is available. */
  fullSetPhotos: readonly PickerPhoto[] | null
  /**
   * The guest's photos so far (1–4, canonical order) when "Your five" may be previewed but not
   * made (D29). Drawn in the browser only: nothing is requested, and Share and Save stay off.
   */
  fullSetPreviewPhotos?: readonly PickerPhoto[] | null
  /** Set on the host's Photos tab; absent for a guest. */
  host?: HostKeepsakeMode
  /** The event plan's entitlement. One style per family (Free) means no style choice at all. */
  features: PlanFeatures
  onClose: () => void
}) {
  const router = useRouter()
  const idBase = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const complete = Boolean(fullSetPhotos && fullSetPhotos.length === 5)
  const [fullSetOpen, setFullSetOpen] = useState(
    complete || Boolean(fullSetPreviewPhotos?.length)
  )
  const [family, setFamily] = useState<KeepsakeFamily>(
    initialFamily === "fullSet" && fullSetOpen ? "fullSet" : "single"
  )
  const [style, setStyle] = useState<KeepsakeStyleId>(preselectedStyle(family))
  const [prep, setPrep] = useState<Prep | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [note, setNote] = useState<Note>(null)
  // Rendered only in the browser (it opens on a tap), so the capability can be read up front.
  const [canShare, setCanShare] = useState<boolean>(() =>
    canShareImageFiles(browserShareCapability())
  )
  const size = useImageSize(photo.displayUrl)

  const hostRoute = host?.fullSetRoute
  const routeFor = useCallback(
    (f: KeepsakeFamily, s: KeepsakeStyleId) =>
      f === "single"
        ? `/e/${encodeURIComponent(token)}/keepsake/photo/${encodeURIComponent(photo.id)}/${s}`
        : hostRoute
          ? hostRoute(s as FullSetStyleId)
          : `/e/${encodeURIComponent(token)}/keepsake/set/${s}`,
    [token, photo.id, hostRoute]
  )
  const key = `${family}:${style}:${photo.id}`
  // "Your five" before there are five: seen, never made (D29).
  const previewOnly = family === "fullSet" && !complete

  // Focus, Escape and scroll lock, as the photo viewer does.
  useEffect(() => {
    closeRef.current?.focus()
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [])
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  // Prepare the selected style only; a newer selection aborts the older fetch.
  useEffect(() => {
    if (previewOnly) return
    const controller = new AbortController()
    fetch(routeFor(family, style), {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if (response.ok) {
          const blob = await response.blob()
          const file = new File([blob], keepsakeFilename(eventName, style), {
            type: "image/jpeg",
          })
          setPrep({ status: "ready", key, file })
          return
        }
        if (response.status === 404 && family === "fullSet") {
          // The five are no longer all available (never explained, product.md §10.2.2).
          setFullSetOpen(false)
          if (initialFamily === "fullSet") {
            onClose()
            router.refresh()
            return
          }
          setNote("fullSetGone")
          setFamily("single")
          setStyle(preselectedStyle("single"))
          return
        }
        if (response.status === 404 || response.status === 403) {
          // The photo or sharing went away while the picker was open: back to the page's truth.
          onClose()
          router.refresh()
          return
        }
        setPrep({ status: "failed", key })
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        console.warn("keepsake: prepare failed", error)
        setPrep({ status: "failed", key })
      })
    return () => controller.abort()
    // `attempt` re-runs the same selection for Try again.
  }, [
    key,
    family,
    style,
    attempt,
    eventName,
    routeFor,
    initialFamily,
    onClose,
    router,
    previewOnly,
  ])

  const current =
    prep && prep.key === key ? prep : { status: "preparing" as const, key }
  const shareBlocked = !canShare

  function select(next: KeepsakeStyleId) {
    if (next === style) return
    setNote(null)
    setStyle(next)
  }

  function switchFamily(next: KeepsakeFamily) {
    if (next === family) return
    setNote(null)
    setFamily(next)
    setStyle(preselectedStyle(next))
  }

  function onShare() {
    if (current.status !== "ready") return
    // No await before this call: the share sheet must open inside the tap.
    void shareFile(current.file, eventName, browserShareCapability()).then(
      (result) => {
        if (result === "failed") setCanShare(false)
        // "cancelled" is silent; "shared" is confirmed by the OS itself.
      }
    )
  }

  const saveHref = `${routeFor(family, style)}?download=1`
  const styles = stylesForPlan(family, features, context.theme.occasion)
  const fivePhotos =
    family === "fullSet"
      ? complete
        ? fullSetPhotos
        : fullSetPreviewPhotos
      : null
  const fivePhotosForChoice = complete ? fullSetPhotos : fullSetPreviewPhotos

  const preview = (
    fit: "width" | "contain",
    source: "display" | "thumbnail",
    s: KeepsakeStyleId,
    className?: string
  ) => {
    if (family === "single") {
      if (!size)
        return (
          <div
            className={cn("bg-surface-subtle", className)}
            style={{ aspectRatio: "4 / 5" }}
          />
        )
      const src = source === "display" ? photo.displayUrl : photo.thumbnailUrl
      return (
        <KeepsakePreview
          fit={fit}
          className={className}
          canvasClassName="shadow-[0_1px_2px_rgb(20_20_20/0.06),0_12px_30px_rgb(20_20_20/0.12)]"
          family="single"
          input={buildSingleKeepsakeInput(
            context,
            s as SingleStyleId,
            { src, ...size },
            photo.message
          )}
        />
      )
    }
    const five = fivePhotos!.map((p) => ({
      src: source === "display" ? p.displayUrl : p.thumbnailUrl,
    }))
    return (
      <KeepsakePreview
        fit={fit}
        className={className}
        canvasClassName="shadow-[0_1px_2px_rgb(20_20_20/0.06),0_12px_30px_rgb(20_20_20/0.12)]"
        family="fullSet"
        input={(previewOnly
          ? buildFullSetPreviewInput
          : buildFullSetKeepsakeInput)(context, s as FullSetStyleId, five)}
      />
    )
  }

  const subtitle = host
    ? `One new image made from ${host.guestName}’s five photos. The originals stay exactly as they were taken.`
    : family === "single"
      ? "A new image made from your photo. Your original stays exactly as you took it."
      : previewOnly
        ? "A preview with the photos you’ve kept so far. Your originals stay exactly as you took them."
        : "One new image made from your five photos. Your originals stay exactly as you took them."

  const statusText =
    note === "fullSetGone"
      ? "Your five together isn’t available right now."
      : note === "saved"
        ? "Saved. Look in your downloads or Photos."
        : current.status === "failed"
          ? "We couldn’t get this keepsake ready. Your photo is safe. Check your connection and try again."
          : shareBlocked
            ? NO_SHARE_SHEET_LINE
            : current.status === "preparing"
              ? "Getting it ready…"
              : "Ready to share."

  // "This photo · Your five" (amended): only from a photo, and only while the five can be made or
  // previewed. Opened from the "Your five" card there is no photo to offer, so no choice at all.
  const familySwitch = !host &&
    fullSetOpen &&
    initialFamily === "single" &&
    fivePhotosForChoice && (
      <FamilyChoice
        value={family}
        onChange={switchFamily}
        photoThumb={photo.thumbnailUrl}
        fiveThumbs={fivePhotosForChoice.map((p) => p.thumbnailUrl)}
      />
    )

  const actions = previewOnly ? (
    <div className="flex flex-col gap-2">
      <p
        role="status"
        className="text-center text-caption font-medium text-ink-muted lg:text-left"
      >
        Sharing and saving your five together is possible once five photos are
        kept.
      </p>
      <div className="flex gap-3">
        <Button size="md" className="flex-1" disabled aria-disabled>
          <Share aria-hidden />
          {KEEPSAKE_CONTROLS.share.label}
        </Button>
        <Button
          variant="secondary"
          size="md"
          className="flex-1"
          disabled
          aria-disabled
        >
          <Download aria-hidden />
          {KEEPSAKE_CONTROLS.save.label}
        </Button>
      </div>
    </div>
  ) : (
    <div className="flex flex-col gap-2">
      <p
        role={current.status === "failed" ? "alert" : "status"}
        aria-live="polite"
        className={cn(
          "flex min-h-5 items-start justify-center gap-1.5 text-center text-caption font-medium lg:justify-start lg:text-left",
          note === "saved" ? "text-success" : "text-ink-muted",
          current.status === "failed" &&
            !note &&
            "rounded-lg bg-surface-subtle px-3 py-2 text-ink",
          current.status !== "failed" && !note && !shareBlocked && "sr-only"
        )}
      >
        {note === "saved" && (
          <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
        )}
        {current.status === "failed" && !note && (
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        )}
        {statusText}
      </p>
      <div className="flex gap-3">
        {current.status === "failed" ? (
          <Button
            size="md"
            className="flex-1"
            onClick={() => {
              setPrep(null)
              setAttempt((n) => n + 1)
            }}
          >
            <RefreshCw aria-hidden />
            Try again
          </Button>
        ) : !shareBlocked ? (
          <Button
            size="md"
            className={cn(
              "flex-1",
              current.status === "preparing" &&
                "bg-brand-tint text-brand-ink shadow-none disabled:bg-brand-tint disabled:text-brand-ink"
            )}
            disabled={current.status !== "ready"}
            aria-disabled={current.status !== "ready"}
            onClick={onShare}
          >
            {current.status === "ready" ? (
              <Share aria-hidden />
            ) : (
              <RefreshCw
                className="animate-spin motion-reduce:animate-none"
                aria-hidden
              />
            )}
            {current.status === "ready"
              ? KEEPSAKE_CONTROLS.share.label
              : "Getting it ready…"}
          </Button>
        ) : null}
        <ButtonAnchor
          href={saveHref}
          variant={
            shareBlocked && current.status !== "failed"
              ? "primary"
              : "secondary"
          }
          size="md"
          className="flex-1"
          onClick={() => setTimeout(() => setNote("saved"), 400)}
        >
          <Download aria-hidden />
          {KEEPSAKE_CONTROLS.save.label}
        </ButtonAnchor>
      </div>
    </div>
  )

  const scope = {
    className: "ff-event-theme",
    style: accentCssVars(accent) as CSSProperties,
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${idBase}-title`}
      {...scope}
      className={cn(
        scope.className,
        "fixed inset-0 z-[60] flex flex-col bg-surface text-ink lg:grid lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_400px]",
        "animate-in duration-200 fade-in motion-reduce:animate-none"
      )}
    >
      {/* Stage: the selected keepsake as large as fits. */}
      <div className="relative hidden min-h-0 flex-col bg-surface-stage lg:flex">
        <div className="absolute top-6 left-6 z-10">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            className="h-11 bg-surface shadow-card"
          >
            <ChevronLeft aria-hidden />
            {host ? "Back to photos" : "Back to your photos"}
          </Button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center px-16 py-[60px]">
          <div
            key={key}
            className="flex size-full animate-in duration-150 fade-in motion-reduce:animate-none"
          >
            {preview("contain", "display", style, "size-full")}
          </div>
        </div>
      </div>

      {/* Panel (desktop) / whole screen (mobile). */}
      <div className="ff-safe-top ff-safe-bottom flex min-h-0 w-full flex-1 flex-col gap-4 px-4 pt-3 pb-4 md:max-lg:mx-auto md:max-lg:max-w-[600px] lg:gap-5 lg:overflow-y-auto lg:border-l lg:border-line lg:px-6 lg:py-8">
        <div className="relative flex items-center justify-center lg:justify-start">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ff-focus absolute left-0 flex size-11 items-center justify-center rounded-full text-ink hover:bg-surface-subtle lg:hidden"
          >
            <X className="size-5" />
          </button>
          <h2
            id={`${idBase}-title`}
            className="text-label font-bold lg:font-heading lg:text-title lg:font-semibold"
          >
            {KEEPSAKE_PICKER_TITLE}
          </h2>
        </div>
        {familySwitch}
        <p className="-mt-1 text-center text-caption font-medium text-ink-muted lg:text-left">
          {subtitle}
        </p>

        <div className="flex min-h-0 flex-1 flex-col gap-4">
          {/* Mobile stage. */}
          <div className="flex min-h-0 flex-1 items-center justify-center rounded-2xl bg-surface-stage p-4 lg:hidden">
            <div
              key={key}
              className="flex size-full animate-in duration-150 fade-in motion-reduce:animate-none"
            >
              {preview("contain", "display", style, "size-full")}
            </div>
          </div>

          {styles.length > 1 && (
            <StylePicker
              label={
                family === "single"
                  ? "Keepsake style"
                  : host
                    ? "Keepsake style for their five"
                    : "Keepsake style for your five"
              }
              styles={styles}
              family={family}
              value={style}
              onChange={select}
              renderThumb={(s) => preview("width", "thumbnail", s)}
            />
          )}
        </div>

        {actions}

        {!host && (
          <OriginalsRow family={family} photo={photo} fivePhotos={fivePhotos} />
        )}
      </div>
    </div>
  )
}

/**
 * The family choice above the stage (design-direction → "Full Set keepsakes → Guest experience",
 * amended): two large options, each with a small picture of what it's made from: the photo
 * tapped, or the five fanned out. No count, progress or "take more" copy. A radiogroup, so arrow
 * keys move between the two.
 */
function FamilyChoice({
  value,
  onChange,
  photoThumb,
  fiveThumbs,
}: {
  value: KeepsakeFamily
  onChange: (family: KeepsakeFamily) => void
  photoThumb: string
  fiveThumbs: readonly string[]
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const options: { id: KeepsakeFamily; label: string; thumb: ReactNode }[] = [
    {
      id: "single",
      label: FAMILY_CHOICE_LABELS.single,
      thumb: (
        // eslint-disable-next-line @next/next/no-img-element -- short-lived signed url
        <img
          src={photoThumb}
          alt=""
          className="size-9 rounded-[4px] object-cover ring-1 ring-black/10"
        />
      ),
    },
    {
      id: "fullSet",
      label: FAMILY_CHOICE_LABELS.fullSet,
      thumb: (
        <span className="relative block h-9 w-14">
          {fiveThumbs.slice(0, 5).map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- short-lived signed url
            <img
              key={i}
              src={src}
              alt=""
              className="absolute top-0.5 size-8 rounded-[3px] object-cover ring-1 ring-white"
              style={{
                left: i * 6,
                transform: `rotate(${(i - 2) * 5}deg)`,
                zIndex: i,
              }}
            />
          ))}
        </span>
      ),
    },
  ]

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (
      !["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(event.key)
    )
      return
    event.preventDefault()
    const next = index === 0 ? 1 : 0
    onChange(options[next].id)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label="Make a keepsake of"
      className="grid grid-cols-2 gap-2"
    >
      {options.map((option, index) => {
        const selected = option.id === value
        return (
          <button
            key={option.id}
            ref={(node) => {
              refs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.id)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              "ff-focus flex min-h-14 items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors",
              selected
                ? "border-brand bg-brand-tint ring-[1.5px] ring-brand"
                : "border-line hover:bg-surface-subtle"
            )}
          >
            <span aria-hidden className="shrink-0">
              {option.thumb}
            </span>
            <span className="min-w-0 flex-1 truncate text-label font-bold text-ink">
              {option.label}
            </span>
            {selected && (
              <Check className="size-4 shrink-0 text-brand-ink" aria-hidden />
            )}
          </button>
        )
      })}
    </div>
  )
}

/**
 * The occasion's styles as one radiogroup, grouped by collection where it has them: a row of real thumbnails with names on phones, a labelled
 * list (thumb, name, line, "· default") on desktop. Selection shows a ring, tint and check, never
 * color alone. Arrow keys move the selection.
 */
function StylePicker({
  label,
  styles,
  family,
  value,
  onChange,
  renderThumb,
}: {
  label: string
  styles: readonly KeepsakeStyleMeta[]
  family: KeepsakeFamily
  value: KeepsakeStyleId
  onChange: (id: KeepsakeStyleId) => void
  renderThumb: (id: KeepsakeStyleId) => ReactNode
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const defaultId = preselectedStyle(family)

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = styles.length - 1
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? index === last
          ? 0
          : index + 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? index === 0
            ? last
            : index - 1
          : null
    if (next === null) return
    event.preventDefault()
    onChange(styles[next].id as KeepsakeStyleId)
    refs.current[next]?.focus()
  }

  // A collection (D34) groups its styles under a small heading; the anchors stay first, unheaded.
  // One radiogroup still, so arrow keys run through every style in order.
  const groups: {
    key: string
    label: string | null
    items: { s: KeepsakeStyleMeta; index: number }[]
  }[] = []
  styles.forEach((s, index) => {
    const key = s.collection?.key ?? ""
    const group = groups.find((g) => g.key === key)
    if (group) group.items.push({ s, index })
    else
      groups.push({
        key,
        label: s.collection?.label ?? null,
        items: [{ s, index }],
      })
  })

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex flex-col gap-3 lg:gap-2"
    >
      {groups.map((group) => (
        <div
          key={group.key}
          role={group.label ? "group" : undefined}
          aria-label={group.label ?? undefined}
          className="flex flex-col gap-1.5"
        >
          {group.label && (
            <span className="px-1 text-micro font-bold tracking-[0.08em] text-ink-muted uppercase">
              {group.label}
            </span>
          )}
          <div className="grid grid-cols-5 gap-2 lg:flex lg:flex-col lg:gap-1.5">
            {group.items.map(({ s, index }) => {
              const selected = s.id === value
              return (
                <button
                  key={s.id}
                  ref={(node) => {
                    refs.current[index] = node
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`${s.label}${s.id === defaultId ? ", default" : ""}. ${s.line}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => onChange(s.id as KeepsakeStyleId)}
                  onKeyDown={(e) => onKeyDown(e, index)}
                  className={cn(
                    "ff-focus group flex min-h-11 min-w-0 flex-col items-center gap-1.5 rounded-lg p-1 text-center transition-colors lg:flex-row lg:items-center lg:gap-3 lg:rounded-xl lg:border lg:px-3 lg:py-2 lg:text-left",
                    selected
                      ? "lg:border-brand lg:bg-brand-tint lg:ring-[1.5px] lg:ring-brand"
                      : "lg:border-transparent lg:hover:bg-surface-subtle"
                  )}
                >
                  <span
                    className={cn(
                      "relative block w-full overflow-hidden rounded-[4px] ring-offset-2 lg:w-12 lg:shrink-0",
                      selected ? "ring-2 ring-brand" : "ring-1 ring-line"
                    )}
                  >
                    {renderThumb(s.id as KeepsakeStyleId)}
                    {selected && (
                      <span className="absolute right-0.5 bottom-0.5 flex size-4 items-center justify-center rounded-full bg-brand text-brand-foreground lg:hidden">
                        <Check className="size-3" aria-hidden />
                      </span>
                    )}
                  </span>
                  <span className="flex min-w-0 flex-col lg:flex-1">
                    <span
                      className={cn(
                        "truncate text-[11px] font-semibold lg:text-label lg:font-bold",
                        selected ? "text-ink" : "text-ink-muted lg:text-ink"
                      )}
                    >
                      {s.label}
                      {s.id === defaultId && (
                        <span className="hidden font-medium text-ink-muted lg:inline">
                          {" "}
                          · default
                        </span>
                      )}
                    </span>
                    <span className="hidden truncate text-caption font-medium text-ink-muted lg:block">
                      {s.line}
                    </span>
                  </span>
                  {selected && (
                    <Check
                      className="hidden size-4 shrink-0 text-brand-ink lg:block"
                      aria-hidden
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

/** Desktop only: the originals stay a separate, always-available download (product.md §10.2). */
function OriginalsRow({
  family,
  photo,
  fivePhotos,
}: {
  family: KeepsakeFamily
  photo: PickerPhoto
  fivePhotos: readonly PickerPhoto[] | null
}) {
  const [saving, setSaving] = useState(false)
  if (family === "single" && !photo.downloadUrl) return null

  async function downloadFive() {
    setSaving(true)
    for (const p of fivePhotos ?? []) {
      if (!p.downloadUrl) continue
      const anchor = document.createElement("a")
      anchor.href = p.downloadUrl
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      await new Promise((resolve) => setTimeout(resolve, 400))
    }
    setSaving(false)
  }

  return (
    <div className="hidden items-center justify-between gap-3 border-t border-line pt-4 lg:flex">
      <div className="flex flex-col">
        <span className="text-micro font-bold tracking-[0.08em] text-ink-muted uppercase">
          {family === "single" ? "Original photo" : "Original photos"}
        </span>
        <span className="text-caption font-medium text-ink-muted">
          {family === "single"
            ? "Exactly as you took it"
            : "Exactly as you took them"}
        </span>
      </div>
      {family === "single" ? (
        <ButtonAnchor
          href={photo.downloadUrl!}
          variant="secondary"
          size="sm"
          className="h-11"
        >
          <Download aria-hidden />
          Download
        </ButtonAnchor>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          className="h-11"
          onClick={downloadFive}
          disabled={saving}
        >
          <Download aria-hidden />
          {saving ? "Saving…" : "Download"}
        </Button>
      )}
    </div>
  )
}
