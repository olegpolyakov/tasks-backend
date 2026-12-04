import { Types } from 'mongoose';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { RecurrenceFrequency } from '@olegpolyakov/core';
import { Project, Task } from '@olegpolyakov/tasks-core';
import { Model } from '@olegpolyakov/backend/db';
import { useDb } from '@olegpolyakov/backend/test/mocks/db';
import { useDocument, useModel } from '@olegpolyakov/backend/test/mocks/models';

import type { Context } from '@/context';
import setupTaskEvents from '@/events/task';
import { ProjectSchema, TaskSchema } from '@/models';

const db = useDb();

describe('Task events', () => {
    const TaskModel = useModel(db, 'Task', TaskSchema, { beforeEach: true });
    const ProjectModel = useModel(db, 'Project', ProjectSchema, { beforeEach: true });

    beforeAll(() => {
        setupTaskEvents({
            models: { 
                Task: TaskModel,
                Project: ProjectModel
            }
        } as Context);
    });

    describe('completed', () => {
        describe('simple task', () => {
            const task = useDocument<Task>(TaskModel, {
                title: 'Simple task',
                userId: '1'
            });

            beforeEach(async () => {
                await TaskModel.update(task.id, {
                    completed: true
                });
            });

            test('the task is completed', async () => {
                const task = await waitForEvent<Task>(TaskModel as unknown as Model, 'completed');

                expect(task.completed).toBe(true);
            });
        });

        describe('a recurrring task', () => {
            const task = useDocument<Task>(TaskModel, {
                title: 'Recurring task',
                userId: '1',
                date: new Date(2026, 0, 1),
                recurrence: {
                    frequency: RecurrenceFrequency.Daily,
                    interval: 1
                }
            });

            beforeEach(async () => {
                await TaskModel.update(task.id, {
                    completed: true
                });

                await waitForEvent<Task>(TaskModel as unknown as Model, 'completed');
                await waitForEvent<Task>(TaskModel as unknown as Model, 'created');
            });

            test('a new task is created after the previous task is completed', async () => {
                const [prevTask, nextTask] = await TaskModel.find({ title: 'Recurring task' }).sort({ date: 1 });

                expect(nextTask.title).toEqual(prevTask.title);
                expect(nextTask.completed).toBe(false);
                expect(nextTask.date!.valueOf()).toBeGreaterThan(prevTask.date!.valueOf());
            });
        });

        describe('a recurring task in a project', () => {
            const task = useDocument<Task>(TaskModel, {
                id: new Types.UUID().toString(),
                title: 'Project task',
                userId: '1',
                date: new Date(2026, 0, 1),
                recurrence: {
                    frequency: RecurrenceFrequency.Daily,
                    interval: 1
                }
            });
            const project = useDocument<Project>(ProjectModel, {
                name: 'Project',
                userId: '1',
                taskIds: [task.id]
            });

            beforeEach(async () => {
                await TaskModel.update(task.id, {
                    completed: true
                });

                ProjectModel.on('updated', console.log);

                await waitForEvent<Task>(TaskModel as unknown as Model, 'created');
                await waitForEvent<Task>(ProjectModel as unknown as Model, 'updated');
            });

            test('a new task in the project created after the previous task is completed', async () => {
                const [prevTask, nextTask] = await TaskModel.find({ title: 'Project task' }).sort({ date: 1 });
                const updatedProject = await ProjectModel.findById(project.id);

                expect(updatedProject?.taskIds).toEqual([prevTask.id, nextTask.id]);
            }, 10000);
        });
    });
});

async function waitForEvent<T = unknown>(Model: Model, event: string): Promise<T> {
    return new Promise((resolve, reject) => {
        Model.once(event, resolve);
        Model.on('error', reject);
    });
}
