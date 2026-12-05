import { Button } from "@mui/material";

type ToggleButtonProps = {
  onChange: (eventType: number) => void;
  eventType: number;
};

export const ToggleButton = ({ onChange, eventType }: ToggleButtonProps) => {
  const mainColor = "#3B82F6";
  return (
    <>
      <Button
        sx={{
          mr: 1,
          mb: 1,
          backgroundColor: eventType === 0 ? mainColor : "transparent",
          color: eventType === 0 ? "#fff" : mainColor,
          border: `1px solid ${mainColor}`,
        }}
        onClick={() => onChange(0)}
      >
        Evento
      </Button>
      <Button
        sx={{
          mb: 1,
          backgroundColor: eventType === 1 ? mainColor : "transparent",
          color: eventType === 1 ? "#fff" : mainColor,
          border: `1px solid ${mainColor}`,
        }}
        onClick={() => onChange(1)}
      >
        Curso
      </Button>
    </>
  );
};
