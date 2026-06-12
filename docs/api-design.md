# Diseno de API Inicial

Base path sugerido: `/api/v1`

## Autenticacion

```http
POST /auth/login
POST /auth/logout
GET  /auth/me
```

## Cursos

```http
GET    /courses
POST   /courses
GET    /courses/{courseId}
PATCH  /courses/{courseId}
POST   /courses/{courseId}/publish
GET    /courses/{courseId}/modules
POST   /courses/{courseId}/modules
PATCH  /modules/{moduleId}
DELETE /modules/{moduleId}
```

## Lecciones y Contenido

```http
GET    /modules/{moduleId}/lessons
POST   /modules/{moduleId}/lessons
GET    /lessons/{lessonId}
PATCH  /lessons/{lessonId}
DELETE /lessons/{lessonId}
POST   /lessons/{lessonId}/content-blocks
PATCH  /content-blocks/{blockId}
DELETE /content-blocks/{blockId}
```

## Experiencia de Aprendizaje

```http
GET   /learning/dashboard
POST  /courses/{courseId}/enroll
GET   /enrollments/{enrollmentId}/progress
PATCH /progress/{progressId}
POST  /lessons/{lessonId}/complete
```

## Banco de Preguntas

```http
GET    /question-banks
POST   /question-banks
GET    /question-banks/{bankId}
POST   /question-banks/{bankId}/questions
PATCH  /questions/{questionId}
DELETE /questions/{questionId}
POST   /questions/{questionId}/options
PATCH  /question-options/{optionId}
```

## Evaluaciones

```http
GET   /assessments
POST  /assessments
GET   /assessments/{assessmentId}
PATCH /assessments/{assessmentId}
POST  /assessments/{assessmentId}/questions
POST  /assessments/{assessmentId}/attempts
GET   /attempts/{attemptId}
POST  /attempts/{attemptId}/answers
POST  /attempts/{attemptId}/submit
```

## Analitica

```http
GET /analytics/instructor/overview
GET /analytics/courses/{courseId}
GET /analytics/courses/{courseId}/questions
GET /analytics/students/{userId}
```

## Certificados

```http
GET  /certificates
GET  /certificates/{certificateId}
POST /certificates/{certificateId}/export
GET  /certificates/verify/{certificateCode}
```

## Contrato de Curso

```json
{
  "id": "course_uuid",
  "title": "Modulo Ofertas",
  "category": "Operacion comercial",
  "difficulty": "intermediate",
  "durationMinutes": 360,
  "status": "published",
  "instructor": {
    "id": "user_uuid",
    "name": "Instructor"
  },
  "modules": [
    {
      "id": "module_uuid",
      "title": "Precio incremental",
      "lessons": [
        {
          "id": "lesson_uuid",
          "title": "Calculo $/MWh incremental",
          "durationMinutes": 45,
          "progressPercent": 60
        }
      ]
    }
  ]
}
```
