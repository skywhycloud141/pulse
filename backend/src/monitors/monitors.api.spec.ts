import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { lookup } from 'dns/promises';
import { CreateMonitorDto } from './dto/create-monitor.dto';
import { UpdateMonitorDto } from './dto/update-monitor.dto';

jest.mock('dns/promises', () => ({ lookup: jest.fn() }));

describe('Monitor API request validation', () => {
  const service = {
    create: jest.fn().mockImplementation((_userId, dto) => ({ id: 'm-1', ...dto })),
    update: jest.fn().mockImplementation((id, _userId, dto) => ({ id, ...dto })),
  };
  const validationPipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    (lookup as jest.Mock).mockImplementation(async (hostname) => {
      if (hostname === 'internal.example.test' || hostname === '127.0.0.1') {
        return [
          {
            address:
              hostname === '127.0.0.1' ? '127.0.0.1' : '10.20.30.40',
            family: 4,
          },
        ];
      }
      return [{ address: '93.184.216.34', family: 4 }];
    });
  });

  async function validateBody<T>(body: object, metatype: new () => T): Promise<T> {
    return validationPipe.transform(body, {
      type: 'body',
      metatype,
      data: '',
    }) as Promise<T>;
  }

  async function expectPrivateAddressRejection(
    body: object,
    metatype: new () => unknown,
  ) {
    try {
      await validateBody(body, metatype);
      throw new Error('Expected request validation to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getStatus()).toBe(400);
      expect(JSON.stringify((error as BadRequestException).getResponse())).toMatch(
        /private or local address/i,
      );
    }
  }

  it('accepts a public URL and rejects private create requests before persistence', async () => {
    const body = await validateBody(
      { name: 'Public monitor', url: 'https://example.com' },
      CreateMonitorDto,
    );
    await service.create('user-1', body);
    expect(service.create).toHaveBeenCalledTimes(1);

    for (const url of [
      'http://127.0.0.1',
      'http://localhost',
      'http://internal.example.test',
    ]) {
      await expectPrivateAddressRejection(
        { name: 'Rejected monitor', url },
        CreateMonitorDto,
      );
      expect(service.create).toHaveBeenCalledTimes(1);
    }
  });

  it('rejects private patch requests before updating the monitor', async () => {
    await expectPrivateAddressRejection(
      { url: 'http://127.0.0.1' },
      UpdateMonitorDto,
    );
    expect(service.update).not.toHaveBeenCalled();
  });
});
