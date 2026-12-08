import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiKeyGuard } from './api-key.guard';

function guardWithKey(apiKey: string | null) {
  const config = {
    get: () => apiKey,
  } as unknown as ConfigService<import('../config/configuration').AppConfig, true>;
  return new ApiKeyGuard(config);
}

function ctx(headerValue?: string) {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        header: (name: string) =>
          name.toLowerCase() === 'x-api-key' ? headerValue : undefined,
      }),
    }),
  } as never;
}

describe('ApiKeyGuard', () => {
  it('allows all traffic when API_KEY is unset', () => {
    expect(guardWithKey(null).canActivate(ctx())).toBe(true);
  });

  it('rejects missing key when configured', () => {
    expect(() => guardWithKey('secret').canActivate(ctx())).toThrow(
      UnauthorizedException,
    );
  });

  it('accepts matching key', () => {
    expect(guardWithKey('secret').canActivate(ctx('secret'))).toBe(true);
  });
});
