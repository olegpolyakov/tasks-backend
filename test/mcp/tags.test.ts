import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mockModel } from '@olegpolyakov/backend/test/mocks/models';

import type { Context } from '@/context';
import createTagTools from '@/mcp/tags';

import { text } from './helpers';

const Tag = mockModel();
const Task = mockModel();

const context = {
    config: {},
    models: {
        Tag,
        Task
    }
} as unknown as Context;
const {
    countTags,
    listTags,
    findTag,
    getTag,
    createTag,
    updateTag,
    deleteTag
} = createTagTools(context);

describe('Tags tools', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe('countTags tool', () => {
        it('counts tags scoped to the user', async () => {
            Tag.countDocuments.mockResolvedValue(2);

            const result = await countTags.call({ userId: 'user-1' });

            expect(result).toEqual(text(2));
            expect(Tag.countDocuments).toHaveBeenCalledWith({ userId: 'user-1' });
        });
    });

    describe('listTags tool', () => {
        it('lists tag names scoped to the user', async () => {
            const tags = [
                { name: 'urgent' },
                { name: 'home' }
            ];
            Tag.find.mockResolvedValue(tags);

            const result = await listTags.call({ userId: 'user-1' });

            expect(result).toEqual(text({ tags }));
            expect(Tag.find).toHaveBeenCalledWith({ userId: 'user-1' });
        });
    });

    describe('findTag tool', () => {
        it('finds a tag by a case-insensitive name query for the user', async () => {
            const tag = { id: '1', name: 'urgent' };
            Tag.get.mockResolvedValue(tag);

            const result = await findTag.call({ query: 'urgent', userId: 'user-1' });

            expect(result).toEqual(text({ tag }));
            expect(Tag.get).toHaveBeenCalledWith({
                name: { $regex: 'urgent', $options: 'i' },
                userId: 'user-1'
            });
        });

        it('throws when the tag is not found', async () => {
            Tag.get.mockRejectedValue(null);

            await expect(findTag.call({ query: 'missing', userId: 'user-1' }))
                .rejects.toThrow('Tag not found');
        });
    });

    describe('getTag tool', () => {
        it('gets a tag by id scoped to the user', async () => {
            const tag = { id: '1', name: 'urgent' };
            Tag.get.mockResolvedValue(tag);

            const result = await getTag.call({ id: '1', userId: 'user-1' });

            expect(result).toEqual(text({ tag }));
            expect(Tag.get).toHaveBeenCalledWith({ _id: '1', userId: 'user-1' });
        });

        it('throws when the tag is not found', async () => {
            Tag.get.mockRejectedValue(null);

            await expect(getTag.call({ id: 'missing', userId: 'user-1' }))
                .rejects.toThrow('Tag not found');
        });
    });

    describe('createTag tool', () => {
        it('creates a tag scoped to the user', async () => {
            const tag = { id: '1', name: 'urgent' };
            Tag.create.mockResolvedValue({ ...tag, userId: 'user-1' });

            const result = await createTag.call({ name: 'urgent', userId: 'user-1' });

            expect(result).toEqual(text({ tag }));
            expect(Tag.create).toHaveBeenCalledWith({ name: 'urgent', userId: 'user-1' });
        });
    });

    describe('updateTag tool', () => {
        it('updates an existing tag', async () => {
            const tag = { id: '1', name: 'updated' };
            Tag.update.mockResolvedValue(tag);

            const result = await updateTag.call({
                id: '1',
                userId: 'user-1',
                data: { name: 'updated' }
            });

            expect(result).toEqual(text({ tag }));
            expect(Tag.update).toHaveBeenCalledWith(
                { _id: '1', userId: 'user-1' },
                { name: 'updated' }
            );
        });

        it('throws when the tag to update is not found', async () => {
            Tag.update.mockRejectedValue(null);

            await expect(updateTag.call({
                id: 'missing',
                userId: 'user-1',
                data: {}
            })).rejects.toThrow('Tag not found');
        });
    });

    describe('deleteTag tool', () => {
        it('deletes a tag scoped to the user and removes it from tasks', async () => {
            const tag = { id: '1', name: 'urgent' };
            Tag.delete.mockResolvedValue(tag);

            const result = await deleteTag.call({ id: '1', userId: 'user-1' });

            expect(result).toEqual(text({ tag }));
            expect(Tag.delete).toHaveBeenCalledWith(
                { _id: '1', userId: 'user-1' }
            );
            expect(Task.updateMany).toHaveBeenCalledWith(
                { tagIds: '1', userId: 'user-1' },
                { $pull: { tagIds: '1' } }
            );
        });

        it('throws when the tag is not found', async () => {
            Tag.delete.mockRejectedValue(null);

            await expect(deleteTag.call({ id: 'missing', userId: 'user-1' }))
                .rejects.toThrow('Tag not found');

            expect(Task.updateMany).not.toHaveBeenCalled();
        });
    });
});