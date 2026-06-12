export const openApiDocument = {
  openapi: "3.0.0",
  info: {
    title: "Training Hub API",
    version: "0.1.0",
    description: "Production-oriented API scaffold for Training Hub LMS."
  },
  paths: {
    "/auth/register": { post: { summary: "Register a user" } },
    "/auth/login": { post: { summary: "Login and receive a JWT" } },
    "/auth/refresh": { post: { summary: "Refresh token placeholder" } },
    "/courses": {
      get: { summary: "List courses" },
      post: { summary: "Create a course" }
    },
    "/courses/{id}": {
      get: { summary: "Get course detail" },
      put: { summary: "Update a course" }
    },
    "/courses/{courseId}/modules": { post: { summary: "Create course module" } },
    "/modules/{id}": {
      put: { summary: "Update module" },
      delete: { summary: "Soft delete module" }
    },
    "/modules/{moduleId}/lessons": { post: { summary: "Create lesson" } },
    "/lessons/{id}": {
      put: { summary: "Update lesson" },
      delete: { summary: "Soft delete lesson" }
    },
    "/lessons/{lessonId}/content-blocks": { post: { summary: "Create content block" } },
    "/content-blocks/{id}": {
      put: { summary: "Update content block" },
      delete: { summary: "Delete content block" }
    },
    "/courses/{id}/enroll": { post: { summary: "Enroll in a course" } },
    "/users/me/courses": { get: { summary: "List current user courses" } },
    "/progress/update": { post: { summary: "Update learning progress" } },
    "/progress/{courseId}": { get: { summary: "Get course progress" } },
    "/learning/lessons/{lessonId}/state": { get: { summary: "Get persisted lesson notes and quick checks" } },
    "/learning/lessons/{lessonId}/notes": { put: { summary: "Persist participant or instructor lesson note" } },
    "/learning/lessons/{lessonId}/checks": { post: { summary: "Persist quick check result for a lesson" } },
    "/resources": {
      get: { summary: "List reusable learning resources by course" },
      post: { summary: "Upload a reusable learning resource" }
    },
    "/resources/link": { post: { summary: "Attach a resource to a lesson as a content block" } },
    "/lessons/{lessonId}/script": {
      get: { summary: "List instructor script steps for a lesson" },
      post: { summary: "Create an instructor script step" }
    },
    "/lessons/{lessonId}/script/reorder": { patch: { summary: "Persist instructor script step order" } },
    "/script-steps/{id}": {
      patch: { summary: "Update an instructor script step" },
      delete: { summary: "Delete an instructor script step" }
    },
    "/assessments": {
      get: { summary: "List assessments" },
      post: { summary: "Create assessment with security mode, scoring and question selection" }
    },
    "/assessments/{id}": { put: { summary: "Update assessment configuration and security mode" } },
    "/assessments/start": { post: { summary: "Start assessment attempt" } },
    "/assessments/answer": { post: { summary: "Autosave one assessment answer" } },
    "/assessments/event": { post: { summary: "Record assessment security event" } },
    "/assessments/submit": { post: { summary: "Submit and grade assessment attempt" } },
    "/assessments/results": { get: { summary: "Get assessment results" } },
    "/questions": {
      get: { summary: "List questions" },
      post: { summary: "Create question" }
    },
    "/questions/{id}": {
      put: { summary: "Update question" }
    },
    "/presentation/state": {
      get: { summary: "Get live presentation state" },
      put: { summary: "Publish live presentation state" }
    },
    "/live-sessions/active": { get: { summary: "Get active live session for a course" } },
    "/live-sessions": {
      get: { summary: "List live session history by course" },
      post: { summary: "Start a persistent live session" }
    },
    "/live-sessions/{id}": { get: { summary: "Get live session report detail" } },
    "/live-sessions/{id}/export.csv": { get: { summary: "Download live session evidence as CSV" } },
    "/live-sessions/{id}/report.html": { get: { summary: "Open printable live session evidence report" } },
    "/live-sessions/{id}/close": { post: { summary: "Close a live session" } },
    "/live-sessions/{id}/progress": { post: { summary: "Persist live session lesson progress" } },
    "/live-sessions/{id}/attendance": { post: { summary: "Update live session attendance" } },
    "/live-sessions/{id}/events": { post: { summary: "Record live session log event" } },
    "/analytics/courses/{courseId}": {
      get: { summary: "Get course analytics" }
    },
    "/certificates/me": {
      get: { summary: "List current user certificates" }
    },
    "/certificates/verify/{verificationId}": {
      get: { summary: "Verify certificate" }
    }
  }
};
