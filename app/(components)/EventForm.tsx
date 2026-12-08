import AddIcon from "@mui/icons-material/Add";
import {
  Box,
  Button,
  Chip,
  Grid,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { TimePicker } from "@mui/x-date-pickers";
import { renderTimeViewClock } from "@mui/x-date-pickers/timeViewRenderers";
import React from "react";
import {
  FormContainer,
  SubmitHandler,
  TextFieldElement,
  useForm,
  CheckboxElement,
} from "react-hook-form-mui";
import { DatePickerElement } from "react-hook-form-mui/date-pickers";
import { EventPlaceField, EventSpeakersField } from "./EventPlaceAndSpeakers";
import { RecurrenceFields } from "./RecurrenceFields";
import { recurrenceSchema } from "./recurrence";
import { EVENT_KINDS, kindLabel, kindTitle } from "./eventKinds";
import { FormCaption } from "./FormCaption";
import { TypeCheckboxes } from "./TypeCheckboxes";
import {
  filledPickerField,
  filledPickerSx,
  filledTextFieldSx,
} from "./filledField";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SaveButton } from "./SaveButton";
import { RegistrationFields } from "./RegistrationFields";
import { registrationErrors, type RegistrationFormData } from "./registration";
import { eventRange, lastsSeveralDays } from "./eventRange";
import { EndDateField } from "./EndDateField";
import { RegistrationModeField } from "./RegistrationModeField";

const fields = z.object({
  name: z.string().trim().min(1, { message: "Por favor ingrese el título" }),
  date: z.date(),
  // The day the event ends: the same as `date` unless it lasts several days.
  endDate: z.date(),
  startTime: z.date(),
  endTime: z.date(),
  address: z.string().optional(),
  description: z.string().optional(),
  recurrence: recurrenceSchema,
  type: z.number(),
  speakers: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
    }),
  ),
  // How the event takes sign-ups. Only new events that do not repeat set it
  // here; for an existing event it is set from the event itself.
  // How a sub-event is entered; only a sub-event has it.
  registrationMode: z.enum(["INHERIT", "OWN", "OPEN"]).optional(),
  // A sub-event with its own sign-up asks for a place in its event first.
  requiresContainerRegistration: z.boolean().optional(),
  registration: z
    .custom<RegistrationFormData>()
    .superRefine((value, context) => {
      for (const message of registrationErrors(value)) {
        context.addIssue({ code: "custom", message });
      }
    }),
});

const schema = fields.superRefine((values, context) => {
  const { start, end } = eventRange(values);
  if (end <= start) {
    context.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "El evento debe terminar después de empezar",
    });
  }
});

export type EventDetailFormData = z.infer<typeof schema>;

type EventFormProps = {
  nodeId: string;
  initialValues: EventDetailFormData;
  submit: SubmitHandler<EventDetailFormData>;
  editable: boolean;
  // Offers the sign-up setup of a sub-event that has its own. An event on its
  // own sets it up from its screen, where the registration lives.
  showRegistration?: boolean;
  // Only what a new event needs: what it is called, what it is and when. The
  // place and the speakers are added from the event's screen afterwards.
  basic?: boolean;
  // An existing event cannot become a course, nor a course an event: its kind
  // is shown as a value instead of buttons.
  lockType?: boolean;
  // The event this one is part of (a sub-event): it stays inside its dates, does
  // not repeat and says how it is entered.
  container?: Readonly<{ title: string; start: Date; end: Date }>;
};

// Side padding of the form and of its sticky footer.
const FORM_PADDING_X = { xs: 2.5, sm: 4 };

export const EventForm = ({
  nodeId,
  initialValues,
  submit,
  editable,
  showRegistration = false,
  basic = false,
  lockType = false,
  container,
}: EventFormProps) => {
  const formContext = useForm({
    defaultValues: initialValues,
    resolver: zodResolver(schema),
  });

  const watch = formContext.watch;

  const type = watch("type");
  const startTime = watch("startTime");
  const endTime = watch("endTime");
  const registration = watch("registration");
  const severalDays = lastsSeveralDays({
    date: watch("date"),
    endDate: watch("endDate"),
  });

  const [changingEntry, setChangingEntry] = React.useState(false);
  // The day an event ends is asked for only when it is another day: until then
  // the end follows the start.
  const [askingEndDay, setAskingEndDay] = React.useState(severalDays);
  const endDayVisible = !basic || askingEndDay || severalDays;

  const registrationFields = (
    <RegistrationFields
      value={registration}
      onChange={(value) =>
        formContext.setValue("registration", value, { shouldDirty: true })
      }
      errors={
        formContext.formState.isSubmitted
          ? registrationErrors(registration)
          : []
      }
    />
  );

  const caption = (text: string, id?: string) => (
    <FormCaption id={id}>{text}</FormCaption>
  );

  // How a sub-event is entered is rarely changed: it is the one of the event
  // unless the organizers say otherwise.
  const entryMode = watch("registrationMode");
  let registrationBody: React.ReactNode = registrationFields;
  if (container && entryMode === "INHERIT" && !changingEntry) {
    registrationBody = (
      <Stack
        direction="row"
        useFlexGap
        spacing={1}
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          <strong>Inscripción:</strong> la del evento. Quien se inscribe al
          evento puede entrar a esta sesión.
        </Typography>
        {editable && (
          <Button
            size="small"
            aria-label="Cambiar la inscripción"
            onClick={() => setChangingEntry(true)}
          >
            Cambiar
          </Button>
        )}
      </Stack>
    );
  } else if (container) {
    registrationBody = (
      <Stack spacing={2}>
        <RegistrationModeField />
        {entryMode === "OWN" && (
          <CheckboxElement
            name="requiresContainerRegistration"
            label={`Solo para quienes ya se inscribieron a «${container.title}»`}
          />
        )}
        {showRegistration &&
          editable &&
          entryMode === "OWN" &&
          registrationFields}
      </Stack>
    );
  }

  const dateField = (
    <DatePickerElement
      sx={filledPickerSx}
      label="Fecha"
      name="date"
      minDate={container?.start}
      maxDate={container?.end}
      required
      inputProps={filledPickerField}
    />
  );

  const startPicker = (
    <TimePicker
      ampm
      label="Hora de inicio"
      sx={filledPickerSx}
      value={startTime}
      onChange={(value) => {
        if (value !== null) {
          formContext.setValue("startTime", value);
        }
      }}
      slotProps={{ textField: filledPickerField }}
      viewRenderers={{
        hours: renderTimeViewClock,
        minutes: renderTimeViewClock,
        seconds: renderTimeViewClock,
      }}
    />
  );

  const endPicker = (
    <TimePicker
      ampm
      label="Hora de fin"
      minTime={severalDays ? undefined : startTime}
      sx={filledPickerSx}
      value={endTime}
      onChange={(value) => {
        if (value !== null) {
          formContext.setValue("endTime", value);
        }
      }}
      slotProps={{
        textField: {
          ...filledPickerField,
          error: Boolean(formContext.formState.errors.endTime),
          helperText: formContext.formState.errors.endTime?.message,
        },
      }}
      viewRenderers={{
        hours: renderTimeViewClock,
        minutes: renderTimeViewClock,
        seconds: renderTimeViewClock,
      }}
    />
  );

  return (
    <FormContainer formContext={formContext} onSuccess={submit}>
      {/* A form that is only shown cannot be typed into. */}
      <Box
        component="fieldset"
        disabled={!editable}
        sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}
      >
        <Stack
          spacing={basic ? 2 : 3}
          sx={{ px: FORM_PADDING_X, pt: basic ? 2 : 3 }}
        >
          {!lockType && caption(kindTitle(type))}
          <Box>
            {container && (
              <Typography
                variant="overline"
                sx={{
                  color: "text.secondary",
                }}
              >
                Parte de «{container.title}»
              </Typography>
            )}
            <TextFieldElement
              fullWidth
              name="name"
              placeholder="Agregar título"
              variant="standard"
              required
              autoFocus
              slotProps={{
                input: { sx: { fontSize: 24, fontWeight: 600 } },
                htmlInput: { "aria-label": "Título" },
              }}
            />
          </Box>
          {lockType ? (
            <Stack spacing={1}>
              {caption("Tipo")}
              <Chip
                label={kindLabel(type)}
                variant="outlined"
                color="primary"
                sx={{ alignSelf: "flex-start" }}
              />
            </Stack>
          ) : (
            <TypeCheckboxes
              name="type"
              label="Tipo"
              options={EVENT_KINDS}
              inline={basic}
            />
          )}
          {basic ? (
            <Stack spacing={1.5}>
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 4 }}>{dateField}</Grid>
                <Grid size={{ xs: 6, sm: 4 }}>{startPicker}</Grid>
                <Grid size={{ xs: 6, sm: 4 }}>{endPicker}</Grid>
              </Grid>
              <EndDateField hidden={!endDayVisible} />
              <Stack
                direction="row"
                useFlexGap
                spacing={1}
                sx={{ alignItems: "center", flexWrap: "wrap" }}
              >
                {!severalDays && (
                  <RecurrenceFields readOnly={!editable} compact />
                )}
                {!endDayVisible && (
                  <Chip
                    icon={<AddIcon />}
                    label="Termina otro día"
                    variant="outlined"
                    onClick={() => setAskingEndDay(true)}
                    sx={{ borderStyle: "dashed" }}
                  />
                )}
              </Stack>
            </Stack>
          ) : (
            <Stack spacing={1}>
              {caption("Cuándo")}
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 5 }}>
                <Stack spacing={2}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Stack spacing={1.5}>
                        <Typography variant="subtitle2" component="p">
                          Empieza
                        </Typography>
                        {dateField}
                        {startPicker}
                      </Stack>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Stack spacing={1.5}>
                        <Typography variant="subtitle2" component="p">
                          Termina
                        </Typography>
                        <EndDateField maxDate={container?.end} />
                        {endPicker}
                      </Stack>
                    </Grid>
                  </Grid>
                  {!severalDays && !container && (
                    <RecurrenceFields readOnly={!editable} />
                  )}
                </Stack>
              </Paper>
            </Stack>
          )}
          {!basic && (
            <Stack spacing={1}>
              {caption("Dónde y quién")}
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 5 }}>
                <Stack spacing={1.5}>
                  <EventPlaceField nodeId={nodeId} editable={editable} />
                  <EventSpeakersField nodeId={nodeId} />
                </Stack>
              </Paper>
            </Stack>
          )}
          <Stack spacing={1}>
            {!basic && caption("Descripción")}
            <TextFieldElement
              fullWidth
              name="description"
              multiline
              minRows={basic ? 2 : 3}
              placeholder="Agregar descripción"
              variant="filled"
              hiddenLabel
              sx={filledTextFieldSx}
              slotProps={{ htmlInput: { "aria-label": "Descripción" } }}
            />
          </Stack>
          {container && (
            <Stack spacing={1}>
              {caption("Inscripción")}
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 5 }}>
                {registrationBody}
              </Paper>
            </Stack>
          )}
        </Stack>
        {editable && (
          // Outside the Stack, which would reset the margins of its children.
          <Box
            sx={{
              position: "sticky",
              bottom: 0,
              zIndex: 1,
              mt: basic ? 2 : 3,
              px: FORM_PADDING_X,
              py: 2,
              bgcolor: "background.paper",
              borderTop: 1,
              borderColor: "divider",
            }}
          >
            <SaveButton
              name="Guardar"
              loading={formContext.formState.isSubmitting}
            />
          </Box>
        )}
      </Box>
    </FormContainer>
  );
};
