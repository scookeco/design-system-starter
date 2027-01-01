import type { ReactElement, ReactNode } from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { cx, type EscapeHatch } from '../../internal/closed-api';
import { Icon } from '../Icon/Icon';
import { CloseIcon } from '../Icon/icons';
import './Dialog.css';
import './Drawer.css';

interface DialogBaseProps extends EscapeHatch {
  /** Accessible name and visible title (unless `hideTitle`). Required. */
  title: string;
  /** Short supporting text, announced with the title. */
  description?: string;
  /** Element that opens the dialog, typically a system Button. It gets aria-expanded and aria-controls. */
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Actions row, pinned to the bottom. Put the primary action last. */
  footer?: ReactNode;
  /** Label of the close button (icon-only, so it needs a name). */
  closeLabel?: string;
  children?: ReactNode;
}

interface CenteredDialogProps extends DialogBaseProps {
  /** Centred over a scrim (the default). Set `side` for a sheet along an edge. */
  side?: undefined;
  size?: 'sm' | 'md' | 'lg';
  hideTitle?: undefined;
}

interface SideDialogProps extends DialogBaseProps {
  /** The edge it slides from: `end` for details and filters, `start` for navigation. */
  side: 'start' | 'end';
  /** Width: `sm` for navigation, `md` (default) for details and filters. */
  size?: 'sm' | 'md';
  /** Keep the title as the accessible name but don't show it (a navigation sheet that shows the brand instead). */
  hideTitle?: boolean;
}

/** `side` chooses the shape: omitted, a centred dialog; `start` or `end`, a side sheet. */
export type DialogProps = CenteredDialogProps | SideDialogProps;

/** @deprecated Use `DialogProps` with `side`. */
export type DrawerProps = Omit<SideDialogProps, 'side'> & { side?: 'start' | 'end' };

function CenteredDialog({
  title,
  description,
  trigger,
  size = 'md',
  footer,
  closeLabel = 'Close',
  children,
  UNSAFE_className,
  UNSAFE_style,
  ...rootProps
}: CenteredDialogProps) {
  return (
    <DialogPrimitive.Root {...rootProps}>
      {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="dialog__overlay">
          <DialogPrimitive.Content
            className={cx('dialog', UNSAFE_className)}
            style={UNSAFE_style}
            data-size={size}
            {...(description ? {} : { 'aria-describedby': undefined })}
          >
            <header className="dialog__header">
              <DialogPrimitive.Title className="dialog__title">{title}</DialogPrimitive.Title>
              <DialogPrimitive.Close className="dialog__close" aria-label={closeLabel}>
                <Icon icon={CloseIcon} />
              </DialogPrimitive.Close>
            </header>
            {description ? <DialogPrimitive.Description className="dialog__description">{description}</DialogPrimitive.Description> : null}
            {children ? <div className="dialog__body">{children}</div> : null}
            {footer ? <footer className="dialog__footer">{footer}</footer> : null}
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function SideDialog({
  title,
  hideTitle = false,
  description,
  side,
  size = 'md',
  trigger,
  footer,
  closeLabel = 'Close',
  children,
  UNSAFE_className,
  UNSAFE_style,
  ...rootProps
}: SideDialogProps) {
  return (
    <DialogPrimitive.Root {...rootProps}>
      {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="drawer__overlay" />
        <DialogPrimitive.Content
          className={cx('drawer', UNSAFE_className)}
          style={UNSAFE_style}
          data-side={side}
          data-size={size}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <header className="drawer__header">
            <DialogPrimitive.Title className={hideTitle ? 'visually-hidden' : 'drawer__title'}>{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close className="drawer__close" aria-label={closeLabel}>
              <Icon icon={CloseIcon} />
            </DialogPrimitive.Close>
          </header>
          {description ? <DialogPrimitive.Description className="drawer__description">{description}</DialogPrimitive.Description> : null}
          {children ? <div className="drawer__body">{children}</div> : null}
          {footer ? <footer className="drawer__footer">{footer}</footer> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * Modal dialog: a centred box over a scrim, or with `side` a sheet along an edge (the drawer: details
 * and filters from the end, navigation from the start). Focus trap, Escape, scroll lock, outside click
 * and focus return come from Radix Dialog.
 */
export function Dialog(props: DialogProps) {
  return props.side ? <SideDialog {...props} /> : <CenteredDialog {...props} />;
}

/** @deprecated Use `<Dialog side="end" />` (or `side="start"`). Kept for one release. */
export function Drawer({ side = 'end', ...props }: DrawerProps) {
  return <Dialog {...props} side={side} />;
}
