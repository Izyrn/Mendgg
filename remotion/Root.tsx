import React from "react";
import { Composition, CalculateMetadataFunction } from "remotion";
import { blankProject } from "../src/lib/templates/kit";
import type { Project } from "../src/lib/types";
import { Main, MainProps } from "./Main";

const defaultProps: MainProps = { project: blankProject(), width: 1920, height: 1080, fps: 60 };

const calculateMetadata: CalculateMetadataFunction<MainProps> = ({ props }) => {
  const seconds = props.project.scenes.reduce((a, s) => a + s.duration, 0);
  return {
    durationInFrames: Math.max(1, Math.round(seconds * props.fps)),
    fps: props.fps,
    width: props.width,
    height: props.height,
  };
};

export const totalSeconds = (p: Project) => p.scenes.reduce((a, s) => a + s.duration, 0);

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Main"
    component={Main}
    durationInFrames={300}
    fps={60}
    width={1920}
    height={1080}
    defaultProps={defaultProps}
    calculateMetadata={calculateMetadata}
  />
);
