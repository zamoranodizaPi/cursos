# Training Hub API Design

## Course Management

```http
GET /api/courses
POST /api/courses
GET /api/courses/{courseId}
PATCH /api/courses/{courseId}
POST /api/courses/{courseId}/publish
```

```http
POST /api/courses/{courseId}/modules
PATCH /api/modules/{moduleId}
POST /api/modules/{moduleId}/lessons
PATCH /api/lessons/{lessonId}
POST /api/lessons/{lessonId}/content-blocks
```

## Learning Experience

```http
POST /api/courses/{courseId}/enroll
GET /api/me/learning
GET /api/me/courses/{courseId}/player
POST /api/progress/content-blocks/{contentBlockId}
```

## Assessment Engine

```http
GET /api/question-banks
POST /api/question-banks
POST /api/question-banks/{bankId}/questions
GET /api/assessments/{assessmentId}
POST /api/assessments/{assessmentId}/start
POST /api/assessment-attempts/{attemptId}/answers
POST /api/assessment-attempts/{attemptId}/submit
GET /api/assessment-attempts/{attemptId}/results
```

## Analytics

```http
GET /api/instructor/courses/{courseId}/analytics
GET /api/instructor/assessments/{assessmentId}/item-analysis
GET /api/me/performance
```

## Certificates

```http
GET /api/me/certificates
POST /api/certificates/{certificateId}/download
GET /verify/{certificateCode}
```

