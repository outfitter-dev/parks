# App shell

Use `AppFrame` for sidebar navigation and `TopBarFrame` from `./top-bar` for a few destinations across the top. Both use `AppNavigation`, including its link renderer and current place identifier.

```tsx
<TopBarFrame
  navigation={navigation}
  place="home"
  search={<Input aria-label="Search posts" placeholder="Search" />}
  actions={<AccountMenu />}
>
  <main>{children}</main>
</TopBarFrame>
```

Supply actual destination URLs in `navigation.items`. Search, account actions and request state belong to the app. Keep search and actions compact at phone width. Navigation moves to a keyboard-operated menu below 56rem of frame width. The menu closes on selection or Escape. Resizing between layouts moves focus to the corresponding visible navigation control when needed.
