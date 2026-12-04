import type { Context } from '@/context';

import tasks from './task';

export default (context: Context) => ({
    tasks: tasks(context)
});
