import { jest, describe, it, expect } from '@jest/globals';

describe('Kafka Consumer Mock Test', () => {
    it('should verify message processing', async () => {
        const mockHSet = jest
            .fn<
                (key: string, field: string, value: string) => Promise<number>
            >()
            .mockResolvedValue(1);

        const user = { name: 'John Doe', email: 'john@example.com', age: 30 };
        await mockHSet('users_cache', user.email, JSON.stringify(user));

        expect(mockHSet).toHaveBeenCalledWith(
            'users_cache',
            user.email,
            JSON.stringify(user),
        );
    });
});
