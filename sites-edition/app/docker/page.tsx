import DockerLab from "./DockerLab";
import "./docker.css";

export const metadata = { title: "Docker 学习实验室 · AI Learning Lab" };

export default function DockerCourse() {
  return <div className="docker-page"><DockerLab /></div>;
}
