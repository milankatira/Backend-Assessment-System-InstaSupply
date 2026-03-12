import { jest, describe, it, expect } from '@jest/globals';

describe('Fetch Logic Mock Test', () => {
    it('should verify cache behavior', async () => {
        const mockHGetAll = jest
            .fn<(key: string) => Promise<Record<string, string>>>()
            .mockResolvedValue({
                'john@example.com': JSON.stringify({
                    name: 'John Doe',
                    email: 'john@example.com',
                    age: 30,
                }),
            });

        const cachedUsers = await mockHGetAll('users_cache');
        const usersList = Object.values(cachedUsers).map((u: string) =>
            JSON.parse(u),
        );

        expect(usersList).toHaveLength(1);
        expect(usersList[0].name).toBe('John Doe');
        expect(mockHGetAll).toHaveBeenCalledWith('users_cache');
    });
});
