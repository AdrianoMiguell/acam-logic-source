from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import Socio, Parceiro, Beneficio, Mensalidade, UsuarioCustom

admin.site.register(Socio)
admin.site.register(Parceiro)
admin.site.register(Beneficio)
admin.site.register(Mensalidade)

@admin.register(UsuarioCustom)
class UsuarioCustomAdmin(UserAdmin):
    list_display = ['username', 'email', 'perfil', 'is_staff', 'is_active']
    fieldsets = UserAdmin.fieldsets + (
        ('Perfil ACAM', {'fields': ('perfil', 'socio')}),
    )
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('Perfil ACAM', {'fields': ('perfil', 'socio')}),
    )
