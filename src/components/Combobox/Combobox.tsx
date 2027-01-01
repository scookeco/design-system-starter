import { useContext, useRef } from 'react';
import { Button, ComboBox, ComboBoxStateContext, Input, ListBox, Popover } from 'react-aria-components';
import { cx, type EscapeHatch } from '../../internal/closed-api';
import { Icon } from '../Icon/Icon';
import { ChevronDownIcon } from '../Icon/icons';
import { ComboboxEscapeCloses, ComboboxOpenOnMount, PickerHelp, PickerLabel, PickerLocale, PickerOption, usePortalContainer } from '../Picker/Picker';
import { Tag } from '../Tag/Tag';
import './Combobox.css';
import './MultiSelect.css';

export interface ComboboxOption {
  value: string;
  label: string;
  /** A second line: an email, a domain, a count. Not matched by typing. */
  description?: string;
  disabled?: boolean;
}

interface ComboboxBaseProps extends EscapeHatch {
  /** Visible label and accessible name. Required. */
  label: string;
  hideLabel?: boolean;
  options: readonly ComboboxOption[];
  placeholder?: string;
  description?: string;
  error?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  required?: boolean;
  /** Form field name: the chosen value is submitted (one value per chosen option when `selection="multiple"`). */
  name?: string;
  /** Shown in the list when nothing matches what was typed. */
  emptyMessage?: string;
  /** Accessible name of the button that opens the list. */
  showOptionsLabel?: string;
  /** Render the list open (gallery and tests). */
  defaultOpen?: boolean;
}

interface SingleComboboxProps extends ComboboxBaseProps {
  /** One value (the default), or several shown as removable chips. */
  selection?: 'single';
  /** The chosen option's value, or null for none. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  removeLabel?: undefined;
}

interface MultipleComboboxProps extends ComboboxBaseProps {
  selection: 'multiple';
  /** The chosen values, in the order they were chosen. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /** Accessible name of each chip's remove button: `(label) => 'Remove Legal'`. */
  removeLabel?: (label: string) => string;
}

/** `selection` chooses the value: a string or null (default), or a list with `selection="multiple"`. */
export type ComboboxProps = SingleComboboxProps | MultipleComboboxProps;

/** @deprecated Use `ComboboxProps` with `selection="multiple"`. */
export type MultiSelectProps = Omit<MultipleComboboxProps, 'selection'>;
/** @deprecated Use `ComboboxOption`. */
export type MultiSelectOption = ComboboxOption;

/** The chosen values as removable chips, in the field before the input. */
function Chosen({ options, removeLabel }: { options: readonly ComboboxOption[]; removeLabel: (label: string) => string }) {
  const state = useContext(ComboBoxStateContext);
  const input = useRef<HTMLElement | null>(null);
  if (!state) return null;
  const chosen = (state.value as readonly (string | number)[]).map(String);
  return (
    <>
      {chosen.map((value) => {
        const option = options.find((o) => o.value === value);
        if (!option) return null;
        return (
          <Tag
            key={value}
            removeLabel={removeLabel(option.label)}
            onRemove={() => {
              state.setValue(chosen.filter((v) => v !== value));
              // Removing a chip takes its button away: focus goes to the input, where choosing continues.
              input.current ??= document.activeElement?.closest('.multi-select')?.querySelector('input') ?? null;
              input.current?.focus();
            }}
          >
            {option.label}
          </Tag>
        );
      })}
    </>
  );
}


function SingleCombobox({
  label,
  hideLabel,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  description,
  error,
  size = 'md',
  disabled,
  required,
  name,
  emptyMessage = 'No matches',
  showOptionsLabel = 'Show options',
  defaultOpen = false,
  UNSAFE_className,
  UNSAFE_style,
}: SingleComboboxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { container, ready } = usePortalContainer(ref);
  return (
    <PickerLocale>
      <ComboBox
        ref={ref}
        className={cx('field', 'combobox', UNSAFE_className)}
        {...(UNSAFE_style ? { style: UNSAFE_style } : {})}
        {...(value !== undefined ? { selectedKey: value } : {})}
        {...(defaultValue !== undefined ? { defaultSelectedKey: defaultValue } : {})}
        onSelectionChange={(key) => onValueChange?.(key === null ? null : String(key))}
        isDisabled={disabled}
        isRequired={required}
        isInvalid={Boolean(error)}
        name={name}
        menuTrigger="focus"
        allowsEmptyCollection
      >
        <PickerLabel label={label} hideLabel={hideLabel} />
        <div className="field__control picker__control" data-size={size} data-invalid={error ? true : undefined} data-disabled={disabled || undefined}>
          <Input className="picker__input" {...(placeholder ? { placeholder } : {})} />
          <Button className="picker__button" aria-label={showOptionsLabel}>
            <Icon icon={ChevronDownIcon} />
          </Button>
        </div>
        <PickerHelp description={description} error={error} />
        <Popover className="picker__popover" offset={4} {...(container ? { UNSTABLE_portalContainer: container } : {})}>
          <ListBox className="picker__listbox" renderEmptyState={() => <p className="picker__empty">{emptyMessage}</p>}>
            {options.map((option) => (
              <PickerOption key={option.value} option={option} />
            ))}
          </ListBox>
        </Popover>
        <ComboboxEscapeCloses />
        {defaultOpen ? <ComboboxOpenOnMount ready={ready} /> : null}
      </ComboBox>
    </PickerLocale>
  );
}

function MultipleCombobox({
  label,
  hideLabel,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  description,
  error,
  size = 'md',
  disabled,
  required,
  name,
  emptyMessage = 'No matches',
  showOptionsLabel = 'Show options',
  removeLabel = (text) => `Remove ${text}`,
  defaultOpen = false,
  UNSAFE_className,
  UNSAFE_style,
}: MultipleComboboxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { container, ready } = usePortalContainer(ref);
  return (
    <PickerLocale>
      <ComboBox
        ref={ref}
        selectionMode="multiple"
        className={cx('field', 'multi-select', UNSAFE_className)}
        {...(UNSAFE_style ? { style: UNSAFE_style } : {})}
        {...(value !== undefined ? { value } : {})}
        {...(defaultValue !== undefined ? { defaultValue } : {})}
        onChange={(keys) => onValueChange?.(keys.map(String))}
        isDisabled={disabled}
        isRequired={required}
        isInvalid={Boolean(error)}
        name={name}
        menuTrigger="focus"
        allowsEmptyCollection
      >
        <PickerLabel label={label} hideLabel={hideLabel} />
        <div className="field__control picker__control multi-select__control" data-size={size} data-invalid={error ? true : undefined} data-disabled={disabled || undefined}>
          <Chosen options={options} removeLabel={removeLabel} />
          <Input className="picker__input multi-select__input" {...(placeholder ? { placeholder } : {})} />
          <Button className="picker__button" aria-label={showOptionsLabel}>
            <Icon icon={ChevronDownIcon} />
          </Button>
        </div>
        <PickerHelp description={description} error={error} />
        <Popover className="picker__popover" offset={4} {...(container ? { UNSTABLE_portalContainer: container } : {})}>
          <ListBox className="picker__listbox" renderEmptyState={() => <p className="picker__empty">{emptyMessage}</p>}>
            {options.map((option) => (
              <PickerOption key={option.value} option={option} />
            ))}
          </ListBox>
        </Popover>
        <ComboboxEscapeCloses />
        {defaultOpen ? <ComboboxOpenOnMount ready={ready} /> : null}
      </ComboBox>
    </PickerLocale>
  );
}

/**
 * A text field with a list of options that narrows as you type: choosing one value from many
 * (an owner from 200 people, an account), or with `selection="multiple"` several values from a
 * longer list (tags, teams, event types in a filter), shown as removable chips while the list stays
 * open. Typing filters by a locale-aware "contains"; ↑ ↓ move, ↵ chooses, Esc closes. Behaviour,
 * ARIA and focus come from React Aria's ComboBox.
 */
export function Combobox(props: ComboboxProps) {
  return props.selection === 'multiple' ? <MultipleCombobox {...props} /> : <SingleCombobox {...props} />;
}

/** @deprecated Use `<Combobox selection="multiple" />`. Kept for one release. */
export function MultiSelect(props: MultiSelectProps) {
  return <MultipleCombobox {...props} selection="multiple" />;
}
