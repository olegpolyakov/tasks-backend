import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mockModel } from '@olegpolyakov/backend/test/mocks/models';

import type { Context } from '@/context';
import createProjectTools from '@/mcp/projects';

import { text } from './helpers';

const Project = mockModel();
const Task = mockModel();

const context = {
    config: {},
    models: {
        Project,
        Task
    }
} as unknown as Context;
const {
    countProjects,
    listProjects,
    findProject,
    getProject,
    createProject,
    updateProject,
    deleteProject
} = createProjectTools(context);

describe('Projects tools', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe('countProjects tool', () => {
        it('counts projects scoped to the user', async () => {
            Project.countDocuments.mockResolvedValue(2);

            const result = await countProjects.call({ userId: 'user-1' });

            expect(result).toEqual(text(2));
            expect(Project.countDocuments).toHaveBeenCalledWith({ userId: 'user-1' });
        });
    });

    describe('listProjects tool', () => {
        it('lists project names scoped to the user', async () => {
            const projects = [
                { name: 'Work' },
                { name: 'Personal' }
            ];
            Project.find.mockResolvedValue(projects);

            const result = await listProjects.call({ userId: 'user-1' });

            expect(result).toEqual(text({ projects }));
            expect(Project.find).toHaveBeenCalledWith({ userId: 'user-1' });
        });
    });

    describe('findProject tool', () => {
        it('finds a project by a case-insensitive name query for the user', async () => {
            const project = { id: '1', name: 'Work' };
            Project.get.mockResolvedValue(project);

            const result = await findProject.call({
                query: 'work',
                userId: 'user-1'
            });

            expect(result).toEqual(text({ project }));
            expect(Project.get).toHaveBeenCalledWith({
                name: { $regex: 'work', $options: 'i' },
                userId: 'user-1'
            });
        });

        it('throws when the project is not found', async () => {
            Project.get.mockRejectedValue(null);

            await expect(findProject.call({ query: 'missing', userId: 'user-1' }))
                .rejects.toThrow('Project not found');
        });
    });

    describe('getProject tool', () => {
        it('gets a project by id scoped to the user', async () => {
            const project = { id: '1', name: 'Work' };
            Project.get.mockResolvedValue(project);

            const result = await getProject.call({ id: '1', userId: 'user-1' });

            expect(result).toEqual(text({ project }));
            expect(Project.get).toHaveBeenCalledWith({ _id: '1', userId: 'user-1' });
        });

        it('throws when the project is not found', async () => {
            Project.get.mockRejectedValue(null);

            await expect(getProject.call({ id: 'missing', userId: 'user-1' }))
                .rejects.toThrow('Project not found');
        });
    });

    describe('createProject tool', () => {
        it('creates a project scoped to the user', async () => {
            const project = { id: '1', name: 'Work' };
            Project.create.mockResolvedValue({ ...project, userId: 'user-1' });

            const result = await createProject.call({ name: 'Work', userId: 'user-1' });

            expect(result).toEqual(text({ project }));
            expect(Project.create).toHaveBeenCalledWith({ name: 'Work', userId: 'user-1' });
        });
    });

    describe('updateProject tool', () => {
        it('updates an existing project', async () => {
            const project = { id: '1', name: 'Updated' };
            Project.update.mockResolvedValue(project);

            const result = await updateProject.call({
                id: '1',
                userId: 'user-1',
                data: { name: 'Updated' }
            });

            expect(result).toEqual(text({ project }));
            expect(Project.update).toHaveBeenCalledWith(
                { _id: '1', userId: 'user-1' },
                { name: 'Updated' }
            );
        });

        it('throws when the project to update is not found', async () => {
            Project.update.mockRejectedValue(null);

            await expect(updateProject.call({
                id: 'missing',
                userId: 'user-1',
                data: {}
            })).rejects.toThrow('Project not found');
        });
    });

    describe('deleteProject tool', () => {
        it('deletes a project scoped to the user', async () => {
            const project = { id: '1', name: 'Work' };
            Project.delete.mockResolvedValue({
                toJSON: () => project,
                taskIds: [],
                sectionData: {}
            });

            const result = await deleteProject.call({ id: '1', userId: 'user-1' });

            expect(result).toEqual(text({ project }));
            expect(Project.delete).toHaveBeenCalledWith(
                { _id: '1', userId: 'user-1' }
            );
            expect(Task.deleteMany).not.toHaveBeenCalled();
        });

        it('deletes the project tasks when requested', async () => {
            Project.delete.mockResolvedValue({
                toJSON: () => ({ id: '1', name: 'Work' }),
                taskIds: ['task-1'],
                sectionData: {
                    section1: { taskIds: ['task-2'] },
                    section2: { taskIds: ['task-3'] }
                }
            });

            await deleteProject.call({
                id: '1',
                userId: 'user-1',
                deleteTasks: 'true'
            });

            expect(Task.deleteMany).toHaveBeenCalledWith({
                _id: { $in: ['task-1', 'task-2', 'task-3'] },
                userId: 'user-1'
            });
        });

        it('throws when the project is not found', async () => {
            Project.delete.mockRejectedValue(null);

            await expect(deleteProject.call({ id: 'missing', userId: 'user-1' }))
                .rejects.toThrow('Project not found');

            expect(Task.deleteMany).not.toHaveBeenCalled();
        });
    });
});