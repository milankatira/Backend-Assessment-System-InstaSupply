import { jest, describe, it, expect } from '@jest/globals';

describe('Upload Logic Mock Test', () => {
    it('should verify mock behavior', async () => {
        // We define the mock functions with appropriate generic types to avoid 'never' issues.
        const mockUpsert = jest
            .fn<
                (
                    name: string,
                    email: string,
                    age: number,
                ) => Promise<{
                    id: number;
                    name: string;
                    email: string;
                    age: number;
                }>
            >()
            .mockResolvedValue({
                id: 1,
                name: 'John Doe',
                email: 'john@example.com',
                age: 30,
            });

        const mockSend = jest
            .fn<(data: any) => Promise<void>>()
            .mockResolvedValue(undefined);

        const user = await mockUpsert('John Doe', 'john@example.com', 30);
        await mockSend({ type: 'USER_UPDATED', payload: user });

        expect(mockUpsert).toHaveBeenCalledWith(
            'John Doe',
            'john@example.com',
            30,
        );
        expect(mockSend).toHaveBeenCalledWith({
            type: 'USER_UPDATED',
            payload: user,
        });
    });
});
