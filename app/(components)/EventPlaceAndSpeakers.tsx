import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import { Avatar, Chip, Typography } from "@mui/material";
import React from "react";
import { AutocompleteElement, useFormContext } from "react-hook-form-mui";
import { useDebounce } from "use-debounce";
import { useGetOrganizationsById, useGetPeople } from "@/app/(api)/generated";
import { filledTextFieldSx } from "./filledField";
import { DEBOUNCE_WAIT_MS } from "./helpers/debouncing";

type FieldProps = Readonly<{ nodeId: string }>;

type Speaker = { id: string; label: string };

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

const FieldLabel = ({
  htmlFor,
  children,
}: Readonly<{ htmlFor: string; children: string }>) => (
  <Typography
    component="label"
    htmlFor={htmlFor}
    variant="caption"
    sx={{ color: "text.secondary", fontWeight: 600 }}
  >
    {children}
  </Typography>
);

// The label and the box of the place: free text, with the address of the sede
// among the options. It lives inside a form that has an `address` field.
export const PlaceAutocomplete = ({ nodeId }: FieldProps) => {
  const { setValue } = useFormContext<{ address?: string }>();
  const { data: location } = useGetOrganizationsById(nodeId);

  return (
    <>
      <FieldLabel htmlFor="event-address">Lugar</FieldLabel>
      <AutocompleteElement
        autocompleteProps={{
          id: "event-address",
          freeSolo: true,
          onInputChange: (_event, newInputValue) => {
            setValue("address", newInputValue);
          },
        }}
        textFieldProps={{
          slotProps: {
            input: { startAdornment: <PlaceOutlinedIcon /> },
          },
          placeholder: " Agregar lugar",
          variant: "filled",
          hiddenLabel: true,
          sx: filledTextFieldSx,
        }}
        name="address"
        options={[location?.address]}
      />
    </>
  );
};

// The place of an event, with the address of the sede one click away. It lives
// inside a form that has an `address` field: the one of the event, or the small
// one that adds only the place afterwards.
export const EventPlaceField = ({
  nodeId,
  editable = true,
}: FieldProps & Readonly<{ editable?: boolean }>) => {
  const { setValue, watch } = useFormContext<{ address?: string }>();
  const { data: location } = useGetOrganizationsById(nodeId);
  const address = watch("address");
  const savedAddress = location?.address;

  return (
    <>
      <PlaceAutocomplete nodeId={nodeId} />
      {editable && savedAddress && address !== savedAddress && (
        <Chip
          label={`Usar la dirección de la sede: ${savedAddress}`}
          variant="outlined"
          onClick={() =>
            setValue("address", savedAddress, { shouldDirty: true })
          }
          sx={{
            alignSelf: "flex-start",
            borderStyle: "dashed",
            maxWidth: "100%",
          }}
        />
      )}
    </>
  );
};

// The speakers of an event, picked among the people of the node.
export const EventSpeakersField = ({ nodeId }: FieldProps) => {
  const { watch } = useFormContext<{ speakers: Speaker[] }>();
  const [search, setSearch] = React.useState("");
  const [searchDebounced] = useDebounce(search, DEBOUNCE_WAIT_MS);
  const { data: people } = useGetPeople({
    organizationId: nodeId,
    searchText: searchDebounced,
  });
  const speakers = watch("speakers");

  return (
    <>
      <FieldLabel htmlFor="event-speakers">Ponentes</FieldLabel>
      <AutocompleteElement
        multiple
        autocompleteProps={{
          id: "event-speakers",
          onInputChange: (_event, newInputValue) => {
            setSearch(newInputValue);
          },
          size: "small",
          // A speaker that is not in the people listed now (a long list, or
          // another search) still shows from the form.
          renderValue: (value, getItemProps) =>
            value.map((speaker, index) => {
              const { key, ...itemProps } = getItemProps({ index });
              const label = speaker?.label ?? speakers[index]?.label ?? "";
              return (
                <Chip
                  key={key}
                  {...itemProps}
                  label={label}
                  avatar={<Avatar>{initials(label)}</Avatar>}
                />
              );
            }),
        }}
        textFieldProps={{
          placeholder: " Agregar ponente(s)",
          variant: "filled",
          hiddenLabel: true,
          sx: filledTextFieldSx,
        }}
        name="speakers"
        options={
          people?.content?.map((x) => ({
            id: x.id,
            label: `${x.firstName ?? ""} ${x.lastName ?? ""}`,
          })) || []
        }
      />
    </>
  );
};
