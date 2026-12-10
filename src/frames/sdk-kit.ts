// Shared word for word with the maintainer's other extensions, which get any change made here too.
// Optional: a repository takes it by naming its path in extension-base.json.
// The SDK UI kit as Solid components: each mounts the kit's control once,
// repaints it when a prop changes and disposes of it with its owner, so a
// frame keeps the host's own controls and their look.
import {
  mountBadge,
  mountBanner,
  mountButton,
  mountCheckbox,
  mountList,
  mountMenu,
  mountSearchField,
  mountSelect,
  mountSwitch,
  mountTabs,
  mountTextField,
  type BadgeProps,
  type BannerProps,
  type ButtonProps,
  type CheckboxProps,
  type Handle,
  type ListProps,
  type MenuProps,
  type SearchFieldProps,
  type SelectProps,
  type TabsProps,
  type TextFieldProps,
} from "@openchamber/sdk/ui";
import type { JSX } from "@solidjs/web";
import { createEffect, onCleanup, untrack } from "solid-js";

/**
 * A copy of `value` with the getters of its plain objects and arrays read, deep: a label
 * of an option that reads the language is read here, where a change repaints, and never
 * in the kit's paint.
 */
const materialize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(materialize);
  if (value === null || typeof value !== "object") return value;
  if (Object.getPrototypeOf(value) !== Object.prototype) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, materialize(item)]));
};

/**
 * The node `mount` makes, with `props` as they are now and as they change.
 * Every kit mount appends its one node to the root it gets, so a fragment
 * hands it over as is.
 */
const kit = <P extends object>(
  mount: (root: Element, initial: P) => Handle<P>,
  props: P,
): JSX.Element => {
  const fragment = document.createDocumentFragment();
  const handle = mount(
    fragment as unknown as Element,
    untrack(() => materialize({ ...props }) as P),
  );
  // Reading every prop, nested ones too, so a change to any, or to the language, repaints.
  createEffect(
    () => materialize({ ...props }) as P,
    (next) => {
      handle.update(next);
    },
    { defer: true },
  );
  onCleanup(() => handle.dispose());
  return fragment.firstChild;
};

export const Button = (props: ButtonProps): JSX.Element => kit(mountButton, props);
export const Badge = (props: BadgeProps): JSX.Element => kit(mountBadge, props);
export const List = (props: ListProps): JSX.Element => kit(mountList, props);
export const Tabs = (props: TabsProps): JSX.Element => kit(mountTabs, props);
export const Select = (props: SelectProps): JSX.Element => kit(mountSelect, props);
export const TextField = (props: TextFieldProps): JSX.Element => kit(mountTextField, props);
export const SearchField = (props: SearchFieldProps): JSX.Element => kit(mountSearchField, props);
export const Checkbox = (props: CheckboxProps): JSX.Element => kit(mountCheckbox, props);
/** The kit's switch, named apart from Solid's `<Switch>`. */
export const Toggle = (props: CheckboxProps): JSX.Element => kit(mountSwitch, props);
/** A button that drops down a menu of actions. */
export const Menu = (props: MenuProps): JSX.Element => kit(mountMenu, props);

/**
 * A banner, mounted once for the props it is given: wrap it in a keyed
 * `<Show>` to replace it, since an update keeps the fields new props leave out.
 */
export const Banner = (props: BannerProps): JSX.Element => kit(mountBanner, props);
