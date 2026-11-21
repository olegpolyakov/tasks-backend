import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mockModel } from '@olegpolyakov/backend/test/mocks/models';

import type { Context } from '@/context';
import createTaskTools from '@/mcp/tasks';

import { text } from './helpers';

describe('Tasks tools', () => {
    const Task = mockModel();

    const context = {
        config: {},
        models: {
            Task
        }
    } as unknown as Context;
    const {
        countTasks,
        listTasks,
        findTask,
        getTask,
        createTask,
        updateTask,
        deleteTask
    } = createTaskTools(context);

    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe('countTasks tool', () => {
        it('counts tasks scoped to the user', async () => {
            Task.countDocuments.mockResolvedValue(2);

            const result = await countTasks.call({ userId: 'user-1' });

            expect(result).toEqual(text(2));
            expect(Task.countDocuments).toHaveBeenCalledWith({ userId: 'user-1' });
        });
    });

    describe('listTasks tool', () => {
        it('lists task titles scoped to the user', async () => {
            const tasks = [
                { title: 'Buy milk' },
                { title: 'Walk dog' }
            ];
            Task.find.mockResolvedValue(tasks);

            const result = await listTasks.call({ userId: 'user-1' });

            expect(result).toEqual(text({ tasks }));
            expect(Task.find).toHaveBeenCalledWith({ userId: 'user-1' }, expect.anything());
        });
    });

    describe('findTask tool', () => {
        it('finds a task by a case-insensitive title query for the user', async () => {
            const task = {
                id: '1',
                title: 'Buy milk'
            };
            Task.get.mockResolvedValue(task);

            const result = await findTask.call({ query: 'milk', userId: 'user-1' });

            expect(result).toEqual(text({ task }));
            expect(Task.get).toHaveBeenCalledWith({
                title: { $regex: 'milk', $options: 'i' },
                userId: 'user-1'
            });
        });

        it('throws when the task is not found', async () => {
            Task.get.mockRejectedValue(null);

            await expect(findTask.call({ query: 'missing', userId: 'user-1' }))
                .rejects.toThrow('Task not found');
        });
    });

    describe('getTask tool', () => {
        it('gets a task by id scoped to the user', async () => {
            const task = {
                id: '1',
                title: 'Buy milk'
            };
            Task.get.mockResolvedValue(task);

            const result = await getTask.call({
                id: '1',
                userId: 'user-1'
            });

            expect(result).toEqual(text({ task }));
            expect(Task.get).toHaveBeenCalledWith({ _id: '1', userId: 'user-1' });
        });

        it('throws when the task is not found', async () => {
            Task.get.mockRejectedValue(null);

            await expect(getTask.call({ id: 'missing', userId: 'user-1' }))
                .rejects.toThrow('Task not found');
        });
    });

    describe('createTask tool', () => {
        it('creates a task scoped to the user', async () => {
            const task = { id: '1', title: 'Buy milk' };
            Task.create.mockResolvedValue({ ...task, userId: 'user-1' });

            const result = await createTask.call({
                title: 'Buy milk',
                userId: 'user-1'
            });

            expect(result).toEqual(text({ task }));
            expect(Task.create).toHaveBeenCalledWith({ title: 'Buy milk', userId: 'user-1' });
        });
    });

    describe('updateTask tool', () => {
        it('updates an existing task', async () => {
            Task.update.mockResolvedValue({
                toJSON: () => ({ id: '1', title: 'Updated' })
            });

            const result = await updateTask.call({
                id: '1',
                userId: 'user-1',
                data: { title: 'Updated' }
            });

            expect(result).toEqual(text({
                task: {
                    title: 'Updated'
                }
            }));
            expect(Task.update).toHaveBeenCalledWith(
                { _id: '1', userId: 'user-1' },
                { title: 'Updated' }
            );
        });

        it('throws when the task to update is not found', async () => {
            Task.update.mockRejectedValue(null);

            await expect(updateTask.call({
                id: 'missing',
                userId: 'user-1',
                data: {}
            })).rejects.toThrow('Task not found');
        });
    });

    describe('deleteTask tool', () => {
        it('deletes a task scoped to the user', async () => {
            const task = {
                id: '1',
                title: 'Buy milk'
            };
            Task.delete.mockResolvedValue(task);

            const result = await deleteTask.call({ id: '1', userId: 'user-1' });

            expect(result).toEqual(text({ task }));
            expect(Task.delete).toHaveBeenCalledWith(
                { _id: '1', userId: 'user-1' }
            );
        });

        it('throws when the task is not found', async () => {
            Task.delete.mockRejectedValue(null);

            await expect(deleteTask.call({ id: 'missing', userId: 'user-1' }))
                .rejects.toThrow('Task not found');
        });
    });
});