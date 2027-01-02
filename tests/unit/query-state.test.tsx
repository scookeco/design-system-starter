// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../src/app/api/client';
import { LoadFailed, NoAccess, queryArm } from '../../src/examples/QueryState';

afterEach(cleanup);

const read = (over: Partial<{ isPending: boolean; isError: boolean; error: unknown }>) => ({ isPending: false, isError: false, error: null, ...over });
const forbidden = new ApiError(403, 'forbidden', 'Not allowed');
const broken = new ApiError(500, 'server', 'Boom');

describe('queryArm: the order of a read’s arms', () => {
  it('pending first, then ready', () => {
    expect(queryArm(read({ isPending: true }))).toBe('pending');
    expect(queryArm(read({}))).toBe('ready');
  });

  it('a 403 is forbidden, never the generic error; other failures are errors', () => {
    expect(queryArm(read({ isError: true, error: forbidden }))).toBe('forbidden');
    expect(queryArm(read({ isError: true, error: broken }))).toBe('error');
    expect(queryArm(read({ isError: true, error: new Error('offline') }))).toBe('error');
  });
});

describe('the shared states', () => {
  it('LoadFailed names what failed and retries', () => {
    const retry = vi.fn();
    render(<LoadFailed what="records" onRetry={retry} />);
    expect(screen.getByText('Couldn’t load records')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('LoadFailed takes another action instead of Retry', () => {
    render(<LoadFailed what="this record" action={<a href="/records">Back</a>} />);
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Back' })).toBeTruthy();
  });

  it('NoAccess says so and offers no retry', () => {
    render(<NoAccess what="records" />);
    expect(screen.getByText('You don’t have access to records')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });
});
