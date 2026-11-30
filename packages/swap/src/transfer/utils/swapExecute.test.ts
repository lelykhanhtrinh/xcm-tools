import { describe, expect, it, vi } from 'vitest';
import type { ExchangeChain, TSwapTransformedOptions } from '../../types';
import { buildSwapExecuteTx } from './swapExecute';

const mockHandleSwapExecuteTransfer = vi.fn().mockResolvedValue('mock-tx');

vi.mock('@paraspell/sdk-core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@paraspell/sdk-core')>();
  return {
    ...actual,
    handleSwapExecuteTransfer: (...args: unknown[]) => mockHandleSwapExecuteTransfer(...args),
  };
});

describe('buildSwapExecuteTx', () => {
  it('clears options.origin inside calculateMinAmountOut to prevent double-deducting DEST_FEE_BUFFER_PCT', async () => {
    const getAmountOut = vi.fn().mockResolvedValue(1000n);
    const dex = { getAmountOut } as unknown as ExchangeChain;
    const options = {
      api: {},
      origin: { chain: 'Polkadot', assetFrom: { symbol: 'DOT' } },
      exchange: {
        chain: 'AssetHubPolkadot',
        api: {},
        assetFrom: { symbol: 'DOT' },
        assetTo: { symbol: 'USDT' },
      },
      destination: { chain: 'Hydration' },
      currencyTo: { symbol: 'USDT' },
      amount: 5000n,
      sender: 'sender-addr',
      recipient: 'recipient-addr',
    } as unknown as TSwapTransformedOptions<unknown, unknown, unknown>;

    await buildSwapExecuteTx(dex, options);

    const passedArgs = mockHandleSwapExecuteTransfer.mock.calls[0][0] as {
      calculateMinAmountOut: (amountIn: bigint) => Promise<bigint>;
    };
    await passedArgs.calculateMinAmountOut(4000n);

    expect(getAmountOut).toHaveBeenCalledTimes(2);
    expect(getAmountOut.mock.calls[0][0].origin).toBeDefined();
    expect(getAmountOut.mock.calls[1][0].origin).toBeUndefined();
  });
});
