---
"@outfitter/parks": minor
---

Use UI SDK for the Toast queue and Attachment preview trigger. Mount one `Toaster` and use `toast(message, options)`, a shortcut such as `toast.success(message)`, or `toast.promise`. Replace Base UI's `actionProps` with `action: { label, onAction }` and its provider, portal and viewport with `ToastRegion` for custom composition. Use `createToaster()` with `toaster` for a scoped queue.
