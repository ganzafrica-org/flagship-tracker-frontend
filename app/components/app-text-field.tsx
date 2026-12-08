import { useState } from "react";
import { FieldError, Input, Label, TextField } from "@heroui/react";

import { PasswordVisibilityButton } from "~/components/password-visibility";
import { fieldControlClass, fieldLabelClass } from "~/components/field-styles";

type AppTextFieldType = "text" | "email" | "tel" | "url" | "search" | "password" | "number" | "date";

interface AppTextFieldProps {
  name: string;
  label: string;
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  type?: AppTextFieldType;
  isRequired?: boolean;
  isDisabled?: boolean;
  className?: string;
  inputMode?: "text" | "decimal" | "numeric" | "email" | "tel" | "url" | "search" | "none";
  min?: number;
  max?: number;
  step?: number;
  description?: string;
  errorMessage?: string;
  autoComplete?: string;
}

export default function AppTextField({
  name,
  label,
  placeholder,
  value,
  onChange,
  type = "text",
  isRequired = false,
  isDisabled = false,
  className = "w-full",
  inputMode,
  min,
  max,
  step,
  description,
  errorMessage,
  autoComplete,
}: AppTextFieldProps) {
  const isPassword = type === "password";
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      name={name}
      isRequired={isRequired}
      isDisabled={isDisabled}
      className={className}
      value={value ?? ""}
      onChange={onChange}
      type={(isPassword && visible ? "text" : type) as never}
    >
      <Label className={fieldLabelClass}>{label}</Label>
      <div className="relative">
        <Input
          className={`${fieldControlClass}${isPassword ? " pr-10" : ""}`}
          placeholder={placeholder}
          inputMode={inputMode}
          min={min}
          max={max}
          step={step}
          autoComplete={autoComplete}
        />
        {isPassword ? (
          <PasswordVisibilityButton visible={visible} onToggle={() => setVisible((value) => !value)} />
        ) : null}
      </div>
      {description ? (
        <p className="mt-1 text-xs text-(--foreground-500)">{description}</p>
      ) : null}
      <FieldError>{errorMessage}</FieldError>
    </TextField>
  );
}
