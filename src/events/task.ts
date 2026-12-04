import type { Context } from '@/context';
import type { TaskDocument } from '@/models';

export default ({
    models: { Task, Project }
}: Context) => {
    Task.on('completed', async (task: TaskDocument) => {
        if (task.recurrence) {
            const { 
                id, 
                title,
                important,
                recurrence,
                content,
                tagIds,
                userId
            } = task.toObject();

            const newTask = await Task.create({
                title,
                completed: false,
                important,
                date: task.getNextDate(),
                recurrence,
                content,
                tagIds,
                userId
            });

            const projects = await Project.find({ taskIds: id }).select('_id').lean();

            if (projects.length > 0) {
                await Promise.all(projects.map(p =>
                    Project.update(p._id, { $push: { taskIds: newTask.id } }))
                );
            }
        }
    });

    Task.on('updated', async (task: TaskDocument, changes) => {
        if (changes.$set.completed) {
            Task.emit('completed', task);
        }
    });

    Task.on('deleted', async (task: TaskDocument) => {
        // TODO Delete subtasks
    });
};
