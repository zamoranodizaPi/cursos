import cors from "cors";
import express from "express";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import { errorHandler } from "./lib/http.js";
import { authRouter } from "./modules/auth/auth.controller.js";
import { userRouter } from "./modules/users/user.controller.js";
import { courseRouter } from "./modules/courses/course.controller.js";
import { curriculumRouter } from "./modules/curriculum/curriculum.controller.js";
import { enrollmentRouter } from "./modules/enrollments/enrollment.controller.js";
import { progressRouter } from "./modules/progress/progress.controller.js";
import { assessmentRouter } from "./modules/assessments/assessment.controller.js";
import { questionRouter } from "./modules/questions/question.controller.js";
import { presentationRouter } from "./modules/presentation/presentation.controller.js";
import { liveSessionRouter } from "./modules/live-sessions/live-session.controller.js";
import { learningRouter } from "./modules/learning/learning.controller.js";
import { resourceRouter } from "./modules/resources/resource.controller.js";
import { certificateRouter } from "./modules/certificates/certificate.controller.js";
import { analyticsRouter } from "./modules/analytics/analytics.controller.js";
import { openApiDocument } from "./openapi.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadRoot = path.resolve(__dirname, "../uploads");

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json({ limit: "30mb" }));
app.use("/uploads", express.static(uploadRoot));

app.get("/health", (_request, response) => {
  response.json({ status: "ok", service: "training-hub-api" });
});

app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));
app.use("/auth", authRouter);
app.use(userRouter);
app.use("/courses", courseRouter);
app.use(presentationRouter);
app.use(liveSessionRouter);
app.use(learningRouter);
app.use(resourceRouter);
app.use(certificateRouter);
app.use(analyticsRouter);
app.use(curriculumRouter);
app.use(enrollmentRouter);
app.use(progressRouter);
app.use(assessmentRouter);
app.use(questionRouter);
app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`Training Hub API listening on port ${env.PORT}`);
});
