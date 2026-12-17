from django.db import migrations, models


def unificar_cargos_para_membro(apps, schema_editor):
    UsuarioCustom = apps.get_model("core", "UsuarioCustom")
    UsuarioCustom.objects.filter(
        cargo_associacao__in=[
            "",
            "Apenas Administrador",
            "Apenas Admin",
            "Administrador",
            "Sócio",
        ]
    ).update(cargo_associacao="Membro")


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0008_contato_home_configs"),
    ]

    operations = [
        migrations.AlterField(
            model_name="usuariocustom",
            name="cargo_associacao",
            field=models.CharField(
                blank=True,
                default="Membro",
                help_text="Papel na associação (ex: Membro, Presidente, Diretor(a), Responsável por...)",
                max_length=120,
                verbose_name="Status / Função na associação",
            ),
        ),
        migrations.RunPython(unificar_cargos_para_membro, migrations.RunPython.noop),
    ]
