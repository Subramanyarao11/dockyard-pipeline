import { IsIn, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator'

export class CreateDeploymentDto {
  @IsIn(['git', 'upload'])
  sourceType!: 'git' | 'upload'

  @IsOptional()
  @IsUrl()
  gitUrl?: string

  @IsOptional()
  @IsString()
  @MaxLength(16_000)
  envText?: string
}

