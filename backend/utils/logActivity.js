
import Activity from '../models/Activity.js';

// Save an application activity in the database.
export async function logActivity({
  type,
  message,
  actor = 'System',
  detail = '',
  meta = {},
}) {
  try {
    // Create a new activity record with the given details.
    await Activity.create({ type, message, actor, detail, meta });
  } catch (err) {
    // Display an error if the activity cannot be saved.
    console.error('Activity log error:', err.message);
  }
}
