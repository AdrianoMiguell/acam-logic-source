from django.db import migrations, models


CONFIGS_CONTATO = [
    {
        "chave": "contato_email",
        "nome": "E-mail de Contato (Home)",
        "valor": "",
        "descricao": "E-mail institucional exibido na seção de contato da página inicial.",
    },
    {
        "chave": "contato_telefone",
        "nome": "Telefone / WhatsApp de Contato (Home)",
        "valor": "",
        "descricao": "Telefone ou WhatsApp institucional exibido na página inicial.",
    },
    {
        "chave": "contato_endereco",
        "nome": "Endereço de Contato (Home)",
        "valor": "",
        "descricao": "Endereço físico da associação exibido na página inicial.",
    },
]


def criar_configs_contato(apps, schema_editor):
    Configuracao = apps.get_model("core", "Configuracao")
    for item in CONFIGS_CONTATO:
        Configuracao.objects.get_or_create(chave=item["chave"], defaults=item)


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0007_telefone_cargo_e_dados_socio"),
    ]

    operations = [
        migrations.AlterField(
            model_name="configuracao",
            name="valor",
            field=models.TextField(blank=True, default="", help_text="Valor da configuração"),
        ),
        migrations.RunPython(criar_configs_contato, migrations.RunPython.noop),
    ]
