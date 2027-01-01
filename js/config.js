/* MathQuest · settings for sign-in and the shared database.
   Leave both empty and the app works without sign-in, with progress only in this browser.
   Fill in only the Project URL and the PUBLISHABLE key (starts with sb_publishable_).
   Never put the secret key, the database password or the Google client secret here. */
globalThis.MQ_CONFIG = {
  supabaseUrl: 'https://uczqpyzpycsmbnttkgcs.supabase.co',
  supabaseKey: 'sb_publishable_pTm7OixDKUZ_ljsQN3qCQQ_UvyMOpd6',
  /* false: the registration page asks for nickname, grade and a parent's email.
     true: it also asks for name, age, school and (optional) the student's email. */
  fullRegistration: false
};
